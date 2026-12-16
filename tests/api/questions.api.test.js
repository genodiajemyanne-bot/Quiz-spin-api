const { randomUUID } = require('crypto');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const uniqueName = (prefix) => `${prefix}-${randomUUID()}`;
let host;
let player;

beforeAll(async () => {
  host = await bearer('2099-0001');
  player = await bearer('2099-0002');
});

async function createLevel() {
  const res = await request(app).post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title: uniqueName('question-level') });
  expect(res.status).toBe(201);
  return res.body.id;
}

function questionPayload(prefix = 'question') {
  return {
    question_text: uniqueName(prefix),
    choice_a: 'Choice A',
    choice_b: 'Choice B',
    choice_c: 'Choice C',
    choice_d: 'Choice D',
    correct_choice: 'A',
    points: 100,
  };
}

test('a host creates a question', async () => {
  const levelId = await createLevel();
  const res = await request(app).post(`/api/v1/question-sets/${levelId}/questions`)
    .set('Authorization', host)
    .send(questionPayload('created-question'));

  expect(res.status).toBe(201);
  expect(res.body.id).toBeDefined();
});

test('rejects a question with two correct choices', async () => {
  const levelId = await createLevel();
  const payload = {
    ...questionPayload('two-correct'),
    choices: [
      { text: 'Choice A', is_correct: true },
      { text: 'Choice B', is_correct: true },
      { text: 'Choice C', is_correct: false },
      { text: 'Choice D', is_correct: false },
    ],
  };
  const res = await request(app).post(`/api/v1/question-sets/${levelId}/questions`)
    .set('Authorization', host)
    .send(payload);

  expect(res.body.error?.code).toBe('VALIDATION_FAILED');
  expect(res.status).toBe(400);
});

test('a player cannot add a question', async () => {
  const levelId = await createLevel();
  const res = await request(app).post(`/api/v1/question-sets/${levelId}/questions`)
    .set('Authorization', player)
    .send(questionPayload('forbidden-question'));

  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(res.status).toBe(403);
});

test('requires a login to list questions', async () => {
  const res = await request(app).get('/api/v1/question-sets/2147483647/questions');

  expect(res.body.error.code).toBe('AUTH_REQUIRED');
  expect(res.status).toBe(401);
});

test('returns 404 when the question does not exist in the level', async () => {
  const levelId = await createLevel();
  const res = await request(app).patch(`/api/v1/question-sets/${levelId}/questions/2147483647`)
    .set('Authorization', host)
    .send({ question_text: uniqueName('missing-question') });

  expect(res.body.error.code).toBe('QUESTION_NOT_FOUND');
  expect(res.status).toBe(404);
});

test('cannot edit a question in a level already used by a game', async () => {
  const levelId = await createLevel();
  const createdQuestion = await request(app).post(`/api/v1/question-sets/${levelId}/questions`)
    .set('Authorization', host)
    .send(questionPayload('frozen-question'));
  expect(createdQuestion.status).toBe(201);

  const session = await request(app).post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: levelId });
  expect(session.status).toBe(201);

  const res = await request(app).patch(`/api/v1/question-sets/${levelId}/questions/${createdQuestion.body.id}`)
    .set('Authorization', host)
    .send({ question_text: uniqueName('edited-question') });

  expect(res.body.error.code).toBe('QUESTION_SET_FROZEN');
  expect(res.status).toBe(409);
});

afterAll(() => sequelize.close());
