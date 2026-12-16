const { randomInt, randomUUID } = require('crypto');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const uniqueName = (prefix) => `${prefix}-${randomUUID()}`;
const uniqueSchoolId = () => `2087-${String(randomInt(1000, 10000))}`;

let host;
let player;
let admin;

beforeAll(async () => {
  host = await bearer('2099-0001');
  player = await bearer('2099-0002');
  admin = await bearer('2099-0900');
});

async function createLevel(title = uniqueName('level')) {
  const res = await request(app).post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title });
  expect(res.status).toBe(201);
  return res.body;
}

async function createAnotherHost() {
  const name = uniqueName('other-host');
  const school_id = uniqueSchoolId();
  const registration = await request(app).post('/api/v1/auth/register').send({
    school_id,
    full_name: name,
    email: `${name}@example.com`,
    password: 'Demo1234',
  });
  expect(registration.status).toBe(201);

  const promotion = await request(app).patch(`/api/v1/users/${registration.body.user_id}/role`)
    .set('Authorization', admin)
    .send({ role: 'HOST' });
  expect(promotion.status).toBe(200);

  return bearer(school_id);
}

test('a host creates a level', async () => {
  const res = await request(app).post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title: uniqueName('created-level') });

  expect(res.status).toBe(201);
  expect(res.body.id).toBeDefined();
});

test('rejects invalid level fields with 400', async () => {
  const res = await request(app).post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title: 'x' });

  expect(res.body.error.code).toBe('VALIDATION_FAILED');
  expect(res.status).toBe(400);
});

test('requires a login to list levels', async () => {
  const res = await request(app).get('/api/v1/question-sets');

  expect(res.body.error.code).toBe('AUTH_REQUIRED');
  expect(res.status).toBe(401);
});

test('a player cannot list levels', async () => {
  const res = await request(app).get('/api/v1/question-sets')
    .set('Authorization', player);

  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(res.status).toBe(403);
});

test('another host cannot edit the level', async () => {
  const level = await createLevel();
  const otherHost = await createAnotherHost();
  const res = await request(app).patch(`/api/v1/question-sets/${level.id}`)
    .set('Authorization', otherHost)
    .send({ title: uniqueName('not-owner') });

  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(res.status).toBe(403);
});

test('returns 404 for a missing level', async () => {
  const res = await request(app).get('/api/v1/question-sets/2147483647')
    .set('Authorization', host);

  expect(res.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
  expect(res.status).toBe(404);
});

test('cannot delete a level used by a game', async () => {
  const level = await createLevel();
  const session = await request(app).post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: level.id });
  expect(session.status).toBe(201);

  const res = await request(app).delete(`/api/v1/question-sets/${level.id}`)
    .set('Authorization', host);

  expect(res.body.error.code).toBe('QUESTION_SET_IN_USE');
  expect(res.status).toBe(409);
});

afterAll(() => sequelize.close());
