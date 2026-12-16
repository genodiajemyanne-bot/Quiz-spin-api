const { randomInt, randomUUID } = require('crypto');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const uniqueName = (prefix) => `${prefix}-${randomUUID()}`;
const uniqueSchoolId = () => `2088-${String(randomInt(1000, 10000))}`;

function account(password = 'Demo1234') {
  const name = uniqueName('auth-test');
  return {
    school_id: uniqueSchoolId(),
    full_name: name,
    email: `${name}@example.com`,
    password,
  };
}

test('registers a new PLAYER account', async () => {
  const res = await request(app).post('/api/v1/auth/register').send(account());

  expect(res.status).toBe(201);
  expect(res.body.role).toBe('PLAYER');
  expect(JSON.stringify(res.body)).not.toContain('password_hash');
});

test('rejects a taken school ID with 409', async () => {
  const user = account();
  const created = await request(app).post('/api/v1/auth/register').send(user);
  expect(created.status).toBe(201);

  const duplicate = await request(app).post('/api/v1/auth/register').send({
    ...user,
    email: `${uniqueName('duplicate')}@example.com`,
  });

  expect(duplicate.body.error.code).toBe('SCHOOL_ID_TAKEN');
  expect(duplicate.status).toBe(409);
});

test('rejects a weak password with 400', async () => {
  const res = await request(app).post('/api/v1/auth/register').send(account('weak'));

  expect(res.body.error.code).toBe('VALIDATION_FAILED');
  expect(res.status).toBe(400);
});

test('rejects a wrong password with 401', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({
    school_id: '2099-0001',
    password: 'WrongPassword123',
  });

  expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  expect(res.status).toBe(401);
});

test('GET /auth/me returns the authenticated account', async () => {
  const res = await request(app).get('/api/v1/auth/me')
    .set('Authorization', await bearer('2099-0001'));

  expect(res.status).toBe(200);
  expect(res.body.school_id).toBe('2099-0001');
});

test('GET /auth/me without a token returns 401', async () => {
  const res = await request(app).get('/api/v1/auth/me');

  expect(res.body.error.code).toBe('AUTH_REQUIRED');
  expect(res.status).toBe(401);
});

test('a PLAYER cannot use an admin-only users endpoint', async () => {
  const res = await request(app).get('/api/v1/users')
    .set('Authorization', await bearer('2099-0002'));

  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(res.status).toBe(403);
});

afterAll(() => sequelize.close());
