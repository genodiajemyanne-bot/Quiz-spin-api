const { randomUUID } = require('crypto');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const uniqueName = (prefix) => `${prefix}-${randomUUID()}`;
let host;
let playerOne;
let playerTwo;
let unseatedPlayer;

beforeAll(async () => {
  host = await bearer('2099-0001');
  playerOne = await bearer('2099-0002');
  playerTwo = await bearer('2099-0003');
  unseatedPlayer = await bearer('2099-0004');
});

async function createLevelWithQuestions() {
  const level = await request(app).post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title: uniqueName('session-level') });
  expect(level.status).toBe(201);

  const makeQuestion = (name, correct_choice) => ({
    question_text: uniqueName(name),
    choice_a: 'Choice A',
    choice_b: 'Choice B',
    choice_c: 'Choice C',
    choice_d: 'Choice D',
    correct_choice,
    points: 100,
  });

  const firstQuestion = await request(app).post(`/api/v1/question-sets/${level.body.id}/questions`)
    .set('Authorization', host)
    .send(makeQuestion('first-question', 'A'));
  const secondQuestion = await request(app).post(`/api/v1/question-sets/${level.body.id}/questions`)
    .set('Authorization', host)
    .send(makeQuestion('second-question', 'B'));
  expect(firstQuestion.status).toBe(201);
  expect(secondQuestion.status).toBe(201);

  return { levelId: level.body.id, questionId: firstQuestion.body.id };
}

test('rejects invalid session input with 400', async () => {
  const res = await request(app).post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: 'not-an-id' });

  expect(res.body.error.code).toBe('VALIDATION_FAILED');
  expect(res.status).toBe(400);
});

test('requires a login to get a current question', async () => {
  const res = await request(app).get('/api/v1/sessions/999999/question');

  expect(res.body.error.code).toBe('AUTH_REQUIRED');
  expect(res.status).toBe(401);
});

test('returns 404 for an unknown session', async () => {
  const res = await request(app).get('/api/v1/sessions/999999');

  expect(res.body.error.code).toBe('SESSION_NOT_FOUND');
  expect(res.status).toBe(404);
});

test('plays a game with two players through answers and the leaderboard', async () => {
  const { levelId, questionId } = await createLevelWithQuestions();
  const createdSession = await request(app).post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: levelId });
  expect(createdSession.status).toBe(201);
  const { code } = createdSession.body;

  const nicknameOne = `One-${randomUUID().slice(0, 8)}`;
  const nicknameTwo = `Two-${randomUUID().slice(0, 8)}`;
  for (const [token, nickname] of [[playerOne, nicknameOne], [playerTwo, nicknameTwo]]) {
    const joined = await request(app).post(`/api/v1/sessions/${code}/players`)
      .set('Authorization', token)
      .send({ nickname });
    expect(joined.status).toBe(201);
  }

  const started = await request(app).patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ status: 'active' });
  expect(started.status).toBe(200);
  expect(started.body.status).toBe('active');

  const currentQuestion = await request(app).get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', playerOne);
  expect(currentQuestion.status).toBe(200);
  expect(JSON.stringify(currentQuestion.body)).not.toContain('is_correct');

  const unseatedAnswer = await request(app).post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', unseatedPlayer)
    .send({ question_id: questionId, choice: 'A' });
  expect(unseatedAnswer.body.error.code).toBe('FORBIDDEN');
  expect(unseatedAnswer.status).toBe(403);

  const answer = { question_id: questionId, choice: 'A' };
  const submitted = await request(app).post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send(answer);
  expect(submitted.status).toBe(201);

  const secondAnswer = await request(app).post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerOne)
    .send(answer);
  expect(secondAnswer.body.error.code).toBe('ALREADY_ANSWERED');
  expect(secondAnswer.status).toBe(409);

  const playerTwoAnswer = await request(app).post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', playerTwo)
    .send({ question_id: questionId, choice: 'B' });
  expect(playerTwoAnswer.status).toBe(201);

  const skipped = await request(app).patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ current_position: 3 });
  expect(skipped.body.error.code).toBe('NOT_NEXT_QUESTION');
  expect(skipped.status).toBe(409);

  const closed = await request(app).patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ status: 'completed' });
  expect(closed.status).toBe(200);

  const leaderboard = await request(app).get(`/api/v1/sessions/${code}/leaderboard`);
  expect(leaderboard.status).toBe(200);
  expect(leaderboard.body.data.map((row) => row.nickname)).toEqual(expect.arrayContaining([nicknameOne, nicknameTwo]));
});

afterAll(() => sequelize.close());
