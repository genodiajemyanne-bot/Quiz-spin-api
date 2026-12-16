# Quiz spin API

Backend API for Quiz spin, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Jemy Anne Genodia (genodiajemyanne-bot), BSCS 3-1 
- Group and game concept: Group 7

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |
| Validation and logging | express-validator, morgan |
| Passwords and login tokens | bcryptjs, jsonwebtoken |
| API testing | Postman |

## Setup

```
git clone https://github.com/genodiajemyanne-bot/Quiz-spin-api.git
cd Quiz-spin-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD` and your own random text in `JWT_SECRET`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | Quiz_spin | Database name |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (64 random hex characters) | Secret that signs login tokens. Never commit this. |
| JWT_EXPIRES_IN | 1h | How long a login token lasts |
| DATABASE_URL | postgres://user:password@host:5432/name | One database address, used on Render instead of the DB_* keys. Leave it out on your own computer. |
| DB_SSL | false | Set to true when the database needs an encrypted connection |
| ADMIN_SCHOOL_ID | (your own) | Only on the deployed server: the school ID of the first admin account |
| ADMIN_PASSWORD | (your own) | Only on the deployed server: that admin's password, at least 12 characters. Never commit this. |
| CORS_ORIGINS | http://localhost:5173 | Websites allowed to call the API from a browser, separated by commas |

## Endpoints

Base URL: `http://localhost:3001/api/v1`

## Live API

- Live API: https://quiz-spin-genodia.onrender.com/api/v1
- Documentation (Swagger UI): https://quiz-spin-genodia.onrender.com/api/v1/docs/
- OpenAPI file: https://quiz-spin-genodia.onrender.com/api/v1/openapi.json
- SE1 portfolio: [technical specification](docs/technical-spec.md), [data dictionary](docs/data-dictionary.md), [API reference](docs/api-reference.md), [user guide](docs/user-guide.md), [SE2 handoff](docs/se2-handoff.md), and [diagrams](docs/diagrams/)

It runs on Render's free plan, so the first request after 15 minutes without traffic can take about a minute. The free database expires on about January 15, 2027, and cover pictures are lost whenever the service restarts, because the free plan has no persistent disk.

### Hub Contract v1.2

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

### Accounts and login (Week 12)

A caller logs in with `POST /auth/login`, then sends the token it gets back as `Authorization: Bearer <token>` on every request that needs an account. A token lasts one hour. Anyone who registers is a PLAYER; only an admin can change a role.

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| POST | /auth/register | Create an account (always a PLAYER) | Anyone | 201 |
| POST | /auth/login | Log in with school ID and password. Answers `{ token, expires_in, user }` | Anyone | 200 |
| GET | /auth/me | Read my own account | Any logged-in account | 200 |
| GET | /users | List accounts, with `?page`, `?limit`, `?sort`, `?order` | An admin | 200 |
| PATCH | /users/{id}/role | Change an account's role (PLAYER, HOST or ADMIN). Not your own. | An admin | 200 |

### Module 1: question sets (Weeks 11 and 13)

Every list answers `{ "data": [...], "meta": { "page", "limit", "total", "pages" } }`. An empty list is still 200. A question set that was used by a game is frozen: adding, changing or deleting its questions answers 409 `QUESTION_SET_FROZEN`. Uploaded pictures are served from `/uploads/...`.

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| GET | /question-sets | List my question sets. Query: `page`, `limit` (1 to 50), `sort` (question_set_id, title, created_at), `order` (asc, desc), `q` (search word for the title). A sort column that is not listed answers 400. | A host | 200 |
| POST | /question-sets | Create a question set | A host | 201 |
| GET | /question-sets/{id} | Read one question set. `?include=questions` adds its questions. | The owner | 200 |
| PATCH | /question-sets/{id} | Change a question set | The owner | 200 |
| DELETE | /question-sets/{id} | Delete a question set (its questions and cover go too) | The owner | 204 |
| PUT | /question-sets/{id}/cover | Upload a cover picture: form-data field `cover`, one PNG or JPEG, at most 1 MB | The owner | 200 (400 wrong type, 413 too big) |
| GET | /question-sets/{id}/questions | List the questions of a set. Query: `page`, `limit` | The owner | 200 |
| POST | /question-sets/{id}/questions | Add a question: `question_text`, `choice_a`, `choice_b`, optional `choice_c` and `choice_d`, `correct_choice` (A to D), optional `points` (0 to 1000). The server sets the position. | The owner | 201 |
| PATCH | /question-sets/{id}/questions/{questionId} | Change a question. To change the choices, send `choice_a`, `choice_b` and `correct_choice` together. | The owner | 200 |
| DELETE | /question-sets/{id}/questions/{questionId} | Delete a question. The positions close up. | The owner | 204 |

### Module 2: sessions and joining (Week 11)

A game is found by its six-digit join code, never by its id.

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| POST | /sessions | Start a game. The server makes the code. | The owner of the question set, or an admin | 201 |
| GET | /sessions/{code} | Read one game | Anyone | 200 |
| PATCH | /sessions/{code} | Change the status (waiting to active to completed). Starting a game needs at least one question (409 `NO_QUESTIONS`). Sending `current_position` instead moves to the next question (see Module 3). Send one of the two, never both. | The host of that game, or an admin | 200 |
| POST | /sessions/{code}/players | Join a game, or rejoin it | Any logged-in account | 201 (new seat), 200 (rejoin) |
| GET | /sessions/{code}/players | List nicknames and scores | Anyone | 200 |

### Module 3: playing a game (Week 14)

A game is `waiting` while players join, `active` while questions are played, and `completed` when the host closes it. When the host starts the game, the first question becomes the current question (`current_position` is 1). The host then moves forward one question at a time. A question can be read and answered only while it is the current question.

| Method | Path | Purpose | Who may call it | Success |
|---|---|---|---|---|
| PATCH | /sessions/{code} | Body `{ "current_position": 2 }` moves to the next question. It must be exactly the current position plus 1. | The host of that game, or an admin | 200 |
| GET | /sessions/{code}/question | Read the current question. The correct answer is never sent. | A logged-in account | 200 |
| POST | /sessions/{code}/answers | Answer the current question: `{ "question_id": 1, "choice": "B" }`. Answers with `is_correct` and `points_awarded`. | A player of that game | 201 |
| GET | /sessions/{code}/leaderboard | Players ranked by score. Query: `limit` (1 to 50). | Anyone | 200 |

Errors that belong to gameplay:

| Status | Code | When |
|---|---|---|
| 409 | NO_QUESTIONS | The host starts a game whose question set is empty |
| 409 | GAME_NOT_ACTIVE | A question is read or answered when the game is not active |
| 409 | NOT_CURRENT_QUESTION | The answer is for a question that is not the current one |
| 409 | ALREADY_ANSWERED | The player already answered this question (one answer per player per question) |
| 409 | NOT_NEXT_QUESTION | The host tries to skip a question or go back |
| 409 | NO_MORE_QUESTIONS | The host moves past the last question. The host closes the game instead. |
| 403 | | The caller has no seat in this game |

#### How the score is worked out

The server decides the time and the score. An answer carries only the question and the choice. The server measures how long the player took from the moment the question started.

```
time limit = 20 seconds per question
wrong answer, or later than the time limit  ->  0 points
correct answer  ->  round( question points x (1 - seconds taken / (2 x 20)) )
```

A correct answer given at once earns almost all the question's points. A correct answer given at the last second earns half. Example: a 1000-point question answered correctly after 10 seconds earns 750 points.

#### The leaderboard

Players are ranked by score, highest first. Players with the same score share a rank and the next rank is skipped (1, 2, 2, 4). Players with the same score are listed in alphabetical order of nickname. The answer is `{ "data": [ { "rank", "nickname", "score" } ] }`.

### Error format

Every failure answers in one shape:

```
{ "error": { "code": "NICKNAME_TAKEN", "message": "That nickname is already used in this game." } }
```

| Status | When |
|---|---|
| 400 | The request is malformed or breaks a validation rule |
| 401 | No valid token was sent, or the school ID or password is wrong |
| 403 | The account may not do this |
| 404 | The row named in the URL does not exist |
| 409 | The request clashes with the current state, for example a taken nickname or school ID |

## Testing with Postman

The collection is in `postman/QuizSpin-API-Week12.postman_collection.json`.

1. Run `npm run db:reset`, then `npm run dev`.
2. In Postman, import the collection file.
3. Open the collection's Variables tab and check that `baseUrl` is `http://localhost:3001/api/v1`. The variables `host`, `otherHost`, `player` and `admin` hold school IDs from the seed data, `password` holds the demo password, and `hubKey` holds the key for `/results` (`dev-hub-key`). The other variables (`code`, `playCode` and so on) are filled in by the tests.
4. Click the three dots beside the collection, choose Run collection, then Run. The "Log in" folder runs first and saves one token per account. Every test passes.
5. To run it from the terminal instead, start the API, then run `npx newman run postman/QuizSpin-API-Week12.postman_collection.json --env-var baseUrl=http://localhost:3001/api/v1 --env-var hubKey=dev-hub-key` from the project folder. The upload tests read the pictures in `postman/fixtures/`, so the command must run from the project folder. Run `npm run db:reset` before every full run.

The collection has 98 requests in these folders: Log in, Question bank, Module 2 - Sessions, Play a whole game, the question-set requests, and Accounts. "Play a whole game" plays a full game with two players, from creating the quiz to reading `/results`.

## How to run the tests

The tests use their own database, named like yours with `_test` at the end (for example `Quiz_spin_test`), so your real data is never touched. Jest rebuilds that database from the migrations and the seed data before every run. Stop `npm run dev` first, then:

```
npm test
```

To see how much of the code the tests run:

```
npm run test:coverage
```

There are 78 tests in 11 files.. The unit tests (`tests/unit/`) check the scoring rule and the game rules in `session.service` with fake repositories (`jest.mock`), so they need no database. The HTTP tests (`tests/api/`) use supertest to send real requests through the whole app to the test database: accounts and tokens, question sets, a whole game from joining to the leaderboard, and the Hub contract. The tests cover about 82% of the lines in `src`.

## What "completed" means in my game

A player completed the game when they answered every question in the question set. Skipped or unanswered questions count as not answered, so that player is not completed. A game is finished when its status is `completed` and `ended_at` is filled in. `GET /results` lists finished games with every player, their score, and whether they completed it.

## Tables

| Table | What it stores |
|---|---|
| users | Accounts (school_id, full_name, email, password_hash, role of PLAYER, HOST or ADMIN) |
| question_sets | A quiz made by a host (host_id, title, description) |
| questions | Multiple-choice questions in a set (question_text, choice_a to choice_d, correct_choice A to D, points) |
| game_sessions | One play of a question set (join_code, status of waiting, active or completed, current_position, question_started_at, started_at, ended_at) |
| players | A user's seat in one game (session_id, user_id, nickname, score, joined_at) |
| answers | One player's answer to one question (player_id, question_id, submitted_choice, is_correct, points_awarded) |

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Demo accounts

After `npm run db:reset`, these accounts exist. All of them use the password `Demo1234`.
This is for development only.

| School ID | Role |
|-----------|------|
| 2099-0001 | HOST |
| 2099-0002 to 2099-0006 | PLAYER |
| 2099-0007 | HOST |
| 2099-0900 | ADMIN |