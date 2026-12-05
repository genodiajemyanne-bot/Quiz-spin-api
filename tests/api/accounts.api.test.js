// HTTP tests with supertest: registering, logging in and the token.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

const newUser = {
  school_id: '2026-7001',
  full_name: 'Test Student',
  email: 'test.student@example.com',
  password: 'Quizspin#2026',
};

test('registering makes a PLAYER, even when the body asks for ADMIN, and hides the hash', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({ ...newUser, role: 'ADMIN' });
  expect(res.status).toBe(201);
  expect(res.body.role).toBe('PLAYER');
  expect(JSON.stringify(res.body)).not.toContain('password_hash');
});

test('registering a taken school ID answers 409', async () => {
  const res = await request(app).post('/api/v1/auth/register').send(newUser);
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
});

test('a weak password answers 400', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({ ...newUser, school_id: '2026-7002', email: 'other@example.com', password: 'abc' });
  expect(res.status).toBe(400);
});

test('logging in answers a token and the role', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({ school_id: newUser.school_id, password: newUser.password });
  expect(res.status).toBe(200);
  expect(typeof res.body.token).toBe('string');
  expect(res.body.user.role).toBe('PLAYER');
});

test('a wrong password and an unknown school ID get the same 401', async () => {
  const wrong = await request(app).post('/api/v1/auth/login').send({ school_id: newUser.school_id, password: 'Wrong-Pass-1' });
  const unknown = await request(app).post('/api/v1/auth/login').send({ school_id: '2026-9999', password: 'Wrong-Pass-1' });
  expect(wrong.status).toBe(401);
  expect(unknown.status).toBe(401);
  expect(unknown.body.error.message).toBe(wrong.body.error.message);
});

test('GET /auth/me answers the account of the token', async () => {
  const res = await request(app).get('/api/v1/auth/me').set('Authorization', await bearer('2099-0001'));
  expect(res.status).toBe(200);
  expect(res.body.school_id).toBe('2099-0001');
});

test('no token and a forged token both answer 401', async () => {
  expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
  const forged = await request(app).get('/api/v1/auth/me').set('Authorization', 'Bearer not.a.token');
  expect(forged.status).toBe(401);
});

test('only an admin may list accounts', async () => {
  const asHost = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0001'));
  expect(asHost.status).toBe(403);
  const asAdmin = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0900'));
  expect(asAdmin.status).toBe(200);
  expect(asAdmin.body.meta).toBeDefined();
});