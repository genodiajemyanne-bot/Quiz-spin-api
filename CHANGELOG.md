# Changelog

All notable changes, newest first.

## 1.0.0 (Week 16): Document and release the API
- Documented all 26 operations in OpenAPI 3 and served Swagger UI.
- Added API contract and HTTP tests; the Jest suite reached 78 tests in 11 files.
- Deployed the API and PostgreSQL database on Render.
- Mapped PostgreSQL RESTRICT violations to `QUESTION_SET_IN_USE`.

## 0.5.0 (Week 15): Prepare the server and automated checks
- Added Helmet, CORS allowlisting, production proxy support and database URL configuration.
- Added the Render start script and admin-account setup.
- Added Jest unit and HTTP tests using a separate test database; coverage reached about 82% of `src`.

## 0.4.0 (Week 14): Add timed gameplay and scoring
- Added current-question, answer-submission and leaderboard endpoints.
- Made the server measure answer time and calculate scores.
- Added sequential question movement and the one-answer-per-player rule.

## 0.3.0 (Week 13): Build the question bank
- Added paginated, sortable and searchable question-set listings.
- Added question create, list, update and delete operations under each set.
- Added PNG/JPEG cover uploads with a 1 MB limit.

## 0.2.0 (Week 12): Add accounts and role-based access
- Added registration, login and the current-account endpoint with bcrypt password hashes and JWTs.
- Added admin endpoints to list accounts and change roles.
- Added PLAYER, HOST and ADMIN roles and demo account credentials.

## 0.1.0 (Weeks 10 to 11): foundation
- Added the initial question-set, session and player modules with database migrations.
- Added the Hub health, game-info and finished-game results endpoints.
