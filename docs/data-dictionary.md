# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-16, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | ; PK | Unique numeric identifier for this answer. |
| `player_id` | integer | no |  | ; FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_one_answer_per_question) | Player who submitted the answer; FK to players with ON DELETE CASCADE. With `question_id`, UNIQUE `uq_one_answer_per_question`. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON DELETE RESTRICT; UNIQUE (uq_one_answer_per_question) | Question being answered; FK to questions with ON DELETE RESTRICT. With `player_id`, UNIQUE `uq_one_answer_per_question`. |
| `submitted_choice` | character varying(1) | no |  | ; CHECK (ck_answers_submitted_choice) | The submitted choice letter; CHECK `ck_answers_submitted_choice`. |
| `is_correct` | boolean | no | `false` |  | Whether the submitted choice was correct. |
| `points_awarded` | integer | no | `0` | ; CHECK (ck_answers_points_nonnegative) | Points earned for this answer; CHECK `ck_answers_points_nonnegative`. |
| `answered_at` | timestamp with time zone | no | `now()` |  | Time the answer was recorded. |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | Unique numeric identifier for this game session. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON DELETE RESTRICT | Question set used for this game; FK to question_sets with ON DELETE RESTRICT. |
| `join_code` | character varying(6) | no |  | ; UNIQUE (game_sessions_join_code_key) | Six-digit code used to find the game; UNIQUE `game_sessions_join_code_key`. |
| `status` | character varying(12) | no | `'waiting'` | ; CHECK (ck_game_sessions_status) | Game state: waiting, active or completed; CHECK `ck_game_sessions_status`. |
| `created_at` | timestamp with time zone | no | `now()` |  | Time the session was created. |
| `started_at` | timestamp with time zone | yes |  |  | Time the host started the game, or null before it starts. |
| `ended_at` | timestamp with time zone | yes |  |  | Time the host completed the game, or null while it is unfinished. |
| `current_position` | integer | yes |  | CHECK (ck_game_sessions_position) | One-based position of the current question; CHECK `ck_game_sessions_position`. |
| `question_started_at` | timestamp with time zone | yes |  |  | Time the current question began, or null before the game starts. |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | ; PK | Unique numeric identifier for this player seat. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_one_seat); UNIQUE (uq_player_nickname) | Game session containing the seat; FK to game_sessions with ON DELETE CASCADE. With `user_id`, UNIQUE `uq_one_seat`; with `nickname`, UNIQUE `uq_player_nickname`. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_one_seat) | Account occupying the seat; FK to users with ON DELETE RESTRICT. With `session_id`, UNIQUE `uq_one_seat`. |
| `nickname` | character varying(24) | no |  | ; UNIQUE (uq_player_nickname) | Name shown for this player in the game; UNIQUE `uq_player_nickname` within the session. |
| `score` | integer | no | `0` | ; CHECK (ck_players_score_nonnegative) | Player's accumulated points; CHECK `ck_players_score_nonnegative`. |
| `joined_at` | timestamp with time zone | no | `now()` |  | Time the player joined the session. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | ; PK | Unique numeric identifier for this question set. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT | Account that owns the set; FK to users with ON DELETE RESTRICT. |
| `title` | character varying(100) | no |  |  | Question-set title. |
| `description` | text | yes |  |  | Optional description of the question set. |
| `created_at` | timestamp with time zone | no | `now()` |  | Time the question set was created. |
| `cover_path` | character varying(255) | yes |  |  | Optional path to the uploaded cover image. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | Unique numeric identifier for this question. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE CASCADE | Question set containing the question; FK to question_sets with ON UPDATE CASCADE and ON DELETE CASCADE. |
| `question_text` | text | no |  |  | Text of the question. |
| `choice_a` | character varying(255) | no |  |  | Text for answer choice A. |
| `choice_b` | character varying(255) | no |  |  | Text for answer choice B. |
| `choice_c` | character varying(255) | yes |  |  | Optional text for answer choice C. |
| `choice_d` | character varying(255) | yes |  |  | Optional text for answer choice D. |
| `correct_choice` | character varying(1) | no |  | ; CHECK (ck_questions_correct_choice) | Letter identifying the correct choice; CHECK `ck_questions_correct_choice`. |
| `points` | integer | no | `10` | ; CHECK (ck_questions_points_positive) | Base points available for the question; CHECK `ck_questions_points_positive` requires a nonnegative value. |
| `createdAt` | timestamp with time zone | no | `now()` |  | Time the question was created. Questions use camel-case `createdAt` and `updatedAt`; other tables use snake-case timestamp names. |
| `updatedAt` | timestamp with time zone | no | `now()` |  | Time the question was last updated. Other tables use snake-case timestamps such as `created_at`, `answered_at` and `joined_at`. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Unique numeric identifier for this account. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | Account's school identifier used for login; UNIQUE `users_school_id_key`. |
| `full_name` | character varying(100) | no |  |  | Account holder's full name. |
| `email` | character varying(255) | no |  | ; UNIQUE (users_email_key) | Account email address; UNIQUE `users_email_key`. |
| `password_hash` | character varying(255) | no |  |  | Bcrypt hash of the account password. |
| `role` | character varying(10) | no | `'PLAYER'` | ; CHECK (ck_users_role) | Account role, PLAYER, HOST or ADMIN; CHECK `ck_users_role`. |
| `created_at` | timestamp with time zone | no | `now()` |  | Time the account was created. |

