# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-16, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | ; PK | [Your description] |
| `player_id` | integer | no |  | ; FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_one_answer_per_question) | [Your description] |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON DELETE RESTRICT; UNIQUE (uq_one_answer_per_question) | [Your description] |
| `submitted_choice` | character varying(1) | no |  | ; CHECK (ck_answers_submitted_choice) | [Your description] |
| `is_correct` | boolean | no | `false` |  | [Your description] |
| `points_awarded` | integer | no | `0` | ; CHECK (ck_answers_points_nonnegative) | [Your description] |
| `answered_at` | timestamp with time zone | no | `now()` |  | [Your description] |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | [Your description] |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON DELETE RESTRICT | [Your description] |
| `join_code` | character varying(6) | no |  | ; UNIQUE (game_sessions_join_code_key) | [Your description] |
| `status` | character varying(12) | no | `'waiting'` | ; CHECK (ck_game_sessions_status) | [Your description] |
| `created_at` | timestamp with time zone | no | `now()` |  | [Your description] |
| `started_at` | timestamp with time zone | yes |  |  | [Your description] |
| `ended_at` | timestamp with time zone | yes |  |  | [Your description] |
| `current_position` | integer | yes |  | CHECK (ck_game_sessions_position) | [Your description] |
| `question_started_at` | timestamp with time zone | yes |  |  | [Your description] |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | ; PK | [Your description] |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_one_seat); UNIQUE (uq_player_nickname) | [Your description] |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_one_seat) | [Your description] |
| `nickname` | character varying(24) | no |  | ; UNIQUE (uq_player_nickname) | [Your description] |
| `score` | integer | no | `0` | ; CHECK (ck_players_score_nonnegative) | [Your description] |
| `joined_at` | timestamp with time zone | no | `now()` |  | [Your description] |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | ; PK | [Your description] |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON DELETE RESTRICT | [Your description] |
| `title` | character varying(100) | no |  |  | [Your description] |
| `description` | text | yes |  |  | [Your description] |
| `created_at` | timestamp with time zone | no | `now()` |  | [Your description] |
| `cover_path` | character varying(255) | yes |  |  | [Your description] |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | [Your description] |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE CASCADE | [Your description] |
| `question_text` | text | no |  |  | [Your description] |
| `choice_a` | character varying(255) | no |  |  | [Your description] |
| `choice_b` | character varying(255) | no |  |  | [Your description] |
| `choice_c` | character varying(255) | yes |  |  | [Your description] |
| `choice_d` | character varying(255) | yes |  |  | [Your description] |
| `correct_choice` | character varying(1) | no |  | ; CHECK (ck_questions_correct_choice) | [Your description] |
| `points` | integer | no | `10` | ; CHECK (ck_questions_points_positive) | [Your description] |
| `createdAt` | timestamp with time zone | no | `now()` |  | [Your description] |
| `updatedAt` | timestamp with time zone | no | `now()` |  | [Your description] |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | [Your description] |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | [Your description] |
| `full_name` | character varying(100) | no |  |  | [Your description] |
| `email` | character varying(255) | no |  | ; UNIQUE (users_email_key) | [Your description] |
| `password_hash` | character varying(255) | no |  |  | [Your description] |
| `role` | character varying(10) | no | `'PLAYER'` | ; CHECK (ck_users_role) | [Your description] |
| `created_at` | timestamp with time zone | no | `now()` |  | [Your description] |

