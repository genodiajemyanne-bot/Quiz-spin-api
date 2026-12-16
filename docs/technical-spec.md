# Technical specification: Quiz Spin API

Version 1.0.0, SE1 final build. Developer: Jemy Anne E Genodia (genodiajemyanne-bot), BSCS 3-1. Group: Group 7.

## 1. Purpose and scope

Quiz Spin is a multiple-choice tournament game for the SorSU Bulan Campus library. Hosts create question sets and start sessions. Players join by code, answer questions and compare scores. The Library Game Hub reads game information and finished-game results. SE1 covers this backend API and its database. SE2 will add the frontend.

## 2. Architecture

![Architecture](diagrams/architecture.png)

For `POST /api/v1/sessions/{code}/answers`, Express applies Helmet, CORS, logging and JSON parsing before routing. The session route loads the current user, requires a login, validates the code and body, then calls the play controller. The controller passes the matched input to the play service. The service checks game state, seat, current question and choice; it measures elapsed time and calculates points. In a transaction, repositories save the answer and update the player's score. The controller returns the result as JSON. Errors pass to the error handler, which returns the standard error shape.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Match paths and order middleware, validators and controllers. Example: `src/routes/session.routes.js`. | Run database queries or contain business rules. |
| Validators | `src/validators` | Check and normalize path, query and body input. Example: `src/validators/session.validator.js`. | Read or write database records. |
| Controllers | `src/controllers` | Read validated input, call a service and format the HTTP response. Example: `src/controllers/play.controller.js`. | Run SQL or decide game rules. |
| Services | `src/services` | Apply business rules and coordinate repositories and transactions. Example: `src/services/play.service.js`. | Read Express requests or send HTTP responses. |
| Repositories | `src/repositories` | Read and write data through Sequelize models. Example: `src/repositories/answer.repository.js`. | Choose HTTP status codes or handle requests. |
| Models | `src/models` | Map database tables and associations to Sequelize. Example: `src/models/game-session.js`. | Handle HTTP routes or request validation. |

## 3. Data

The PostgreSQL database has six tables: users, question_sets, questions, game_sessions, players and answers. See the [data dictionary](./data-dictionary.md) for every column.

![ERD](diagrams/erd.png)

PostgreSQL enforces these rules:

- UNIQUE: `users_school_id_key` becomes 409 `SCHOOL_ID_TAKEN`; `users_email_key` becomes 409 `EMAIL_TAKEN`; `uq_player_nickname` becomes 409 `NICKNAME_TAKEN`; and `uq_one_answer_per_question` becomes 409 `ALREADY_ANSWERED`. `uq_one_seat` prevents two seats for the same account and session; a racing duplicate is treated as a rejoin. Join-code collisions are retried by the service.
- CHECK: `ck_users_role`, `ck_questions_correct_choice`, `ck_questions_points_positive`, `ck_game_sessions_status`, `ck_game_sessions_position`, `ck_players_score_nonnegative`, `ck_answers_submitted_choice` and `ck_answers_points_nonnegative` enforce valid stored values. The constraint map has no dedicated codes for CHECK failures; an unhandled database error returns 500 `INTERNAL_ERROR`.
- Foreign keys: question_sets.host_id references users with ON DELETE RESTRICT; questions.question_set_id references question_sets with ON DELETE CASCADE and ON UPDATE CASCADE; game_sessions.question_set_id references question_sets with ON DELETE RESTRICT; players.session_id references game_sessions with ON DELETE CASCADE; players.user_id references users with ON DELETE RESTRICT; answers.player_id references players with ON DELETE CASCADE; answers.question_id references questions with ON DELETE RESTRICT. The known session-to-set restriction becomes 409 `QUESTION_SET_IN_USE`; other recognized unmapped foreign-key violations become 409 `CONFLICT`.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | `bcryptjs` hashes passwords with 10 rounds. The API does not return the password hash. |
| Login and tokens | Login issues an HS256 JWT. It expires after one hour. Protected requests send `Authorization: Bearer <token>`. The API reloads the account and role for each token-authenticated request. |
| Roles | The roles are PLAYER, HOST and ADMIN. Registration always creates a PLAYER. Guards restrict host and admin routes. |
| Input | `express-validator` checks and normalizes request input before controllers run. Controllers use matched input. |
| Your game's trust boundary | The server records when a question starts, measures answer time and calculates points. The question response never includes `correct_choice`. |
| Browsers (CORS) | Helmet sets security headers. CORS allows only origins listed in `CORS_ORIGINS`. |
| The Hub | `GET /results` requires `X-Hub-Key`; the Hub also reads `/health` and `/game-info`. |

## 5. Quality

The Jest suite has 78 unit and HTTP tests in 11 files. Coverage is about 82% of lines in `src`. The Postman collection has 98 requests and 151 assertions; the full run passes after a database reset. `npm run check` runs the automatic check used after pushes.

## 6. Deployment

Render runs the free web service and free PostgreSQL database in Singapore. `npm run start:render` applies migrations, runs the admin setup script and starts the server. The API is at https://quiz-spin-genodia.onrender.com/api/v1 and Swagger UI is at https://quiz-spin-genodia.onrender.com/api/v1/docs/. The service sleeps after 15 minutes without traffic, and its first request can take about a minute. The free database expires around January 15, 2027. Cover files are lost when the service restarts because the free plan has no persistent disk.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| The server measures answer time and calculates points. | A client must not be trusted to choose its time or score. | Accepting client-submitted time or points. |
| Freeze questions after their set has been used in a game. | Existing game results stay tied to the questions that were played. | Letting hosts edit a set after it has been played. |
| Derive question position from question order. | Positions close up after a question is deleted. | Storing a separate position value and supporting reorder operations. |
| Store bcrypt password hashes instead of plain passwords. | A database leak must not reveal usable passwords. | Password encryption or storing plain text. |
| Return the same login failure for unknown and wrong credentials. | The API does not reveal which school IDs have accounts. | Separate failures for unknown IDs and wrong passwords. |
| Keep question sets separate from played sessions. | A played session keeps the set and questions it used. | Allowing questions to be edited while sessions are running. |
