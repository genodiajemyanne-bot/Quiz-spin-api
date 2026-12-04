# Development journey: Quiz spin API

Student: Jemy Anne Genodia · Section: 3-1 · Group: Group 7

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Dec 1 to Dec 3, 2026 · Time spent: about 9 hours
- Goal: Let people register and log in with a password, and use a token so the API knows who is calling and which role they have.
- What I built: `POST /auth/register`, `POST /auth/login` and `GET /auth/me`, plus `GET /users` and `PATCH /users/{id}/role` for admins. Files: `auth.validator.js`, `auth.service.js`, `auth.controller.js`, `auth.routes.js`, and the matching `user.*` files. I also added a migration that makes the roles PLAYER, HOST and ADMIN, a seeder that gives the demo accounts a real password hash, and a demo admin account. The Postman collection now logs in first and sends `Authorization: Bearer` (51 requests, 83 tests). I tested each endpoint by hand in Postman before running the whole collection.
- Evidence: https://github.com/genodiajemyanne-bot/Quiz-spin-api/pull/5 · 49edcab, c8c28ba, d2d8bce
- Problem I hit: My first migration to add `password_hash` failed with `column "password_hash" of relation "users" already exists`. Then I saw that my seeded accounts had lowercase roles (`host`, `player`) and a fake hash, but the new code checks for `HOST` and `PLAYER`. Later, my first Newman run failed all 51 requests with 0B received, and `git checkout` kept failing with "Deletion of directory failed" because my project was inside OneDrive.
- How I solved it: I deleted the migration that failed. I looked at the real database in pgAdmin to see the `users` columns, the `ck_users_role` rule and the seeded rows. Then I wrote a new migration (`uppercase-roles`) and a new seeder (`demo-passwords`) instead of editing my Week 10 seeders, and I tested it with `npm run db:reset` from an empty database. For Newman, the API was not running, so I started it with `npm run dev` in its own terminal and ran Newman in a second one, and then all 83 tests passed. For OneDrive, I cloned the project again into `C:\dev`, copied my `.env` by hand, and work there now.
- Decision I made and why: A wrong password and an unknown school ID give the same 401 answer (`INVALID_CREDENTIALS`), so nobody can find out which school IDs have accounts. The cost is that a real user who mistypes their ID is not told which part was wrong. I also made everyone who registers a PLAYER, so nobody can make themselves an admin.
- Changes to my design set: The `users.role` values are now PLAYER, HOST and ADMIN (the check rule changed), and `password_hash` stores a bcrypt hash. The endpoint table has five new endpoints and new error codes: `INVALID_CREDENTIALS`, `INVALID_TOKEN`, `SCHOOL_ID_TAKEN`, `EMAIL_TAKEN`, `CANNOT_CHANGE_OWN_ROLE`.
- What I would explain to a classmate: The server never keeps your password, only a scrambled version of it called a hash. When you log in, it checks your password against the hash and gives you a token that says who you are and what your role is. You send the token with every request. Anyone can read a token, but nobody can change it without the secret, so the secret must stay in `.env` and never go on GitHub.

## M2 · The question bank
- Dates worked: Dec 3 to Dec 4, 2026 · Time spent: about 4 hours
- Goal: Let a host manage a bank of questions: list question sets with paging, sorting and search, add and edit questions inside a set, and upload a cover picture.
- What I built: `GET /question-sets` with `?page`, `?limit`, `?sort`, `?order` and `?q`; the questions endpoints under `/question-sets/:id/questions` (list, add, edit, delete); `?include=questions` on "read one"; and `PUT /question-sets/:id/cover` for one PNG or JPEG of at most 1 MB. I added a `Question` model, a migration with a nullable `cover_path` column, and the `question.*` files for each layer. The Postman collection has a new "Question bank" folder (86 requests in total, all passing after `npm run db:reset`).
- Evidence: https://github.com/genodiajemyanne-bot/Quiz-spin-api/pull/7 · 58da1ae, fcc97ff, 3cd48bf
- Problem I hit: After I added the new routes, the API crashed with `TypeError: argument handler must be a function`. Later my first Newman run showed 5 failed assertions.
- How I solved it: I printed the exports of each controller with `node -e "console.log(Object.keys(require(...)))"`. `question-set.controller.js` was missing `get` and `uploadCover`, because I had edited the wrong controller file. I pasted the right code into `question-set.controller.js` and added `toJson` to the exports of `question.controller.js`. The 5 failed assertions came from old data, because I ran Newman again without `npm run db:reset`, and after a reset they all passed.
- Decision I made and why: A question set that was used by a game is frozen, so adding, changing or deleting its questions answers 409 `QUESTION_SET_FROZEN`. Inside a transaction, the server locks the set's row, checks for games and then writes, so a game cannot start in between. The cost is that a host cannot fix a typo in a set that was already played, and has to make a new set. The position of a question comes from its order in the set, not from a column, so the positions close up after a delete, but a host cannot reorder questions.
- Changes to my design set: `question_sets` has a new nullable column `cover_path`. The endpoint table has the new question and cover endpoints, and the list parameters. There are new error codes: `QUESTION_SET_FROZEN`, `QUESTION_NOT_FOUND`, `INVALID_FILE_TYPE`, `FILE_TOO_LARGE`, `COVER_REQUIRED`.
- What I would explain to a classmate: Never trust the file name a client sends. The server picks its own name for the picture, so nobody can write to another folder or replace someone else's file. Also, `?include=questions` loads a set and all its questions in one query, instead of one query for each question.

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report