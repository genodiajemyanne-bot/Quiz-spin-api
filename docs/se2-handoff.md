# SE2 handoff: building the Quiz Spin frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://quiz-spin-genodia.onrender.com/api/v1 |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | OpenAPI 3.0.3 at `/openapi.json`; Swagger UI at `/docs/`; source: `src/docs/openapi.yaml` |
| CORS | Add the frontend's exact origin to `CORS_ORIGINS`. Local development uses `http://localhost:5173`. The production frontend origin is not specified in this repository. |
| Login | Send `Authorization: Bearer <token>` on protected calls. Login tokens last one hour. On 401 `INVALID_TOKEN`, send the user to log in again. |
| First request | The free Render service sleeps after 15 minutes without traffic. The first request after sleep can take about a minute. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Register and sign in | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Host question sets | `GET /question-sets`, `POST /question-sets`, `GET /question-sets/{id}`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}`, `PUT /question-sets/{id}/cover` |
| Host question editor | `GET /question-sets/{id}/questions`, `POST /question-sets/{id}/questions`, `PATCH /question-sets/{id}/questions/{questionId}`, `DELETE /question-sets/{id}/questions/{questionId}` |
| Session lobby and controls | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `POST /sessions/{code}/players`, `PATCH /sessions/{code}` |
| Player question and answer | `GET /sessions/{code}/question`, `POST /sessions/{code}/answers` |
| Leaderboard | `GET /sessions/{code}/leaderboard` |
| Admin accounts | `GET /users`, `PATCH /users/{id}/role` |
| Library Game Hub results | `GET /health`, `GET /game-info`, `GET /results` (send `X-Hub-Key`) |

## Known limits and the SE2 backlog

1. The free PostgreSQL database expires around January 15, 2027. Arrange a replacement before then.
2. Cover images are stored on the service's local disk and are lost when the service restarts.
3. The API has no real-time push endpoint. Poll the current-question and leaderboard endpoints while a game is active.
