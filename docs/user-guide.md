# User guide: Quiz Spin API

How each kind of user works with the API. Base URL: https://quiz-spin-genodia.onrender.com/api/v1. Try endpoints in Swagger UI at `/api/v1/docs/`.

## Players

1. Register with `POST /auth/register`. Send `school_id`, `full_name`, `email` and `password`. A school ID looks like `2099-0001`. Passwords must be 8 to 72 characters and include a letter and a number. New accounts are PLAYER accounts.
2. Log in with `POST /auth/login`, sending `school_id` and `password`. Copy the returned token. In Swagger UI, use **Authorize** and enter `Bearer <token>`. The token lasts one hour.
3. Ask the host for the six-digit code. Sign in, then send `POST /sessions/{code}/players` with a `nickname` of 2 to 24 characters. A new seat returns 201. Joining again with the same account returns 200 and keeps the existing seat and score. New seats are only available before the game starts.
4. When the host starts the game, call `GET /sessions/{code}/question` to read the current question and choices. Send `POST /sessions/{code}/answers` with `question_id` and one `choice` letter, A, B, C or D. The response includes whether it was correct and the points earned. The question response does not reveal the correct choice.
5. Read `GET /sessions/{code}/leaderboard` to see ranks, nicknames and scores. The optional `limit` is from 1 to 50.

A player completed the game by answering every question in the set. Skipped or unanswered questions do not count as completed.

## Hosts

1. Sign in with a HOST account. Create a set using `POST /question-sets` with `title` and optional `description`. Add questions with `POST /question-sets/{id}/questions`. Include `question_text`, `choice_a`, `choice_b`, `correct_choice`, optional `choice_c` and `choice_d`, and optional `points`. `correct_choice` must be one letter, A to D, and name a choice that has text. A set can also have a PNG or JPEG cover uploaded to `PUT /question-sets/{id}/cover`, using the multipart field `cover` and a maximum file size of 1 MB.
2. Create a session with `POST /sessions` and body `{ "question_set_id": 1 }`. Share the returned `code` with players and let them join. Then start the session with `PATCH /sessions/{code}` and body `{ "status": "active" }`. A set needs at least one question.
3. Read the current question with `GET /sessions/{code}/question`. Move forward with `PATCH /sessions/{code}` and body `{ "current_position": 2 }`, using exactly the next position. After the last question, close the game with `{ "status": "completed" }`.

## Admins

The first admin on a new deployment is created by the startup admin script when its deployment settings are supplied; the deployed database does not load the demo seed accounts. An admin can list accounts with `GET /users` and change another account's role with `PATCH /users/{id}/role`, sending `{ "role": "HOST" }`, `{ "role": "PLAYER" }` or `{ "role": "ADMIN" }`. An admin cannot change their own role. Public registration cannot create HOST or ADMIN accounts.

## The Library Game Hub

The Hub reads `GET /results` with the `X-Hub-Key` header. The optional `since` query value filters for games that ended after that date and time. The response contains `game`, `developer`, `generated_at` and `results`. Each finished game includes its code, start and end times, player school IDs, nicknames, scores, completion flags and podium.

## When something goes wrong

Errors use `{ "error": { "code": "...", "message": "..." } }`. A 400 may have `VALIDATION_FAILED` or `INVALID_JSON`. A 401 may have `INVALID_CREDENTIALS`, `AUTH_REQUIRED` or `INVALID_TOKEN`; log in again if the token is expired. A 403 `FORBIDDEN` means the account lacks the required role or game seat. A 404 may be `QUESTION_SET_NOT_FOUND` or `SESSION_NOT_FOUND`. A 409 may be `NO_QUESTIONS`, `GAME_NOT_ACTIVE`, `NOT_CURRENT_QUESTION`, `ALREADY_ANSWERED`, `NOT_NEXT_QUESTION`, `NO_MORE_QUESTIONS`, `QUESTION_SET_FROZEN`, `QUESTION_SET_IN_USE` or `NICKNAME_TAKEN`. See the OpenAPI document for the other endpoint-specific codes.
