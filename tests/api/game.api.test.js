// HTTP tests: question sets, then a whole game from start to leaderboard.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

const question = (text, right, points = 1000) => ({
  question_text: text,
  choice_a: 'Choice A',
  choice_b: 'Choice B',
  choice_c: 'Choice C',
  choice_d: 'Choice D',
  correct_choice: right,
  points,
});

let host; let otherHost; let ana; let ben;
let setId; let q1; let q2; let code;

beforeAll(async () => {
  host = await bearer('2099-0001');
  otherHost = await bearer('2099-0007');
  ana = await bearer('2099-0002');
  ben = await bearer('2099-0003');
});

describe('question sets', () => {
  test('a player may not list question sets, and no token answers 401', async () => {
    expect((await request(app).get('/api/v1/question-sets').set('Authorization', ana)).status).toBe(403);
    expect((await request(app).get('/api/v1/question-sets')).status).toBe(401);
  });

  test('a title that is too short answers 400', async () => {
    const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'ab' });
    expect(res.status).toBe(400);
  });

  test('a host creates a set and lists it with paging', async () => {
    const created = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'Test game set' });
    expect(created.status).toBe(201);
    setId = created.body.id;
    const list = await request(app).get('/api/v1/question-sets?limit=50').set('Authorization', host);
    expect(list.status).toBe(200);
    expect(list.body.meta.total).toBeGreaterThanOrEqual(1);
  });

  test('another host may not change the set', async () => {
    const res = await request(app).patch(`/api/v1/question-sets/${setId}`).set('Authorization', otherHost).send({ title: 'Stolen' });
    expect(res.status).toBe(403);
  });

  test('a correct_choice outside A to D answers 400', async () => {
    const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(question('Bad one?', 'E'));
    expect(res.status).toBe(400);
  });

  test('the host adds two questions', async () => {
    const one = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(question('Question one?', 'B'));
    const two = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(question('Question two?', 'A'));
    expect(one.status).toBe(201);
    expect(two.status).toBe(201);
    q1 = one.body.id || one.body.question_id;
    q2 = two.body.id || two.body.question_id;
  });
});

describe('a whole game', () => {
  const answer = (token, questionId, choice) =>
    request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', token).send({ question_id: questionId, choice });

  test('the host starts a game and gets a six-digit code', async () => {
    const res = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: setId });
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[1-9][0-9]{5}$/);
    code = res.body.code;
  });

  test('a game that has not started shows no question', async () => {
    const res = await request(app).get(`/api/v1/sessions/${code}/question`).set('Authorization', ana);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('GAME_NOT_ACTIVE');
  });

  test('two players join, and joining again is a rejoin', async () => {
    expect((await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', ana).send({ nickname: 'Ana' })).status).toBe(201);
    expect((await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', ben).send({ nickname: 'Ben' })).status).toBe(201);
    expect((await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', ana).send({ nickname: 'Ana' })).status).toBe(200);
  });

  test('the host starts the game and the first question is current', async () => {
    const res = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'active' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('active');
    expect(res.body.current_position).toBe(1);
  });

  test('the question is shown without its correct answer', async () => {
    const res = await request(app).get(`/api/v1/sessions/${code}/question`).set('Authorization', ana);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('correct_choice');
  });

  test('a correct answer scores points, a wrong one scores 0', async () => {
    const right = await answer(ana, q1, 'B');
    expect(right.status).toBe(201);
    expect(right.body.is_correct).toBe(true);
    expect(right.body.points_awarded).toBeGreaterThan(500);
    const wrong = await answer(ben, q1, 'A');
    expect(wrong.status).toBe(201);
    expect(wrong.body.points_awarded).toBe(0);
  });

  test('a second answer to the same question answers 409', async () => {
    const res = await answer(ana, q1, 'B');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_ANSWERED');
  });

  test('an answer for another question, and a non-player, are refused', async () => {
    expect((await answer(ben, q2, 'A')).status).toBe(409);
    expect((await answer(otherHost, q1, 'B')).status).toBe(403);
  });

  test('the host cannot skip a question', async () => {
    const res = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ current_position: 3 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_NEXT_QUESTION');
  });

  test('the host moves on and both players answer question 2', async () => {
    const next = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ current_position: 2 });
    expect(next.status).toBe(200);
    expect((await answer(ana, q2, 'A')).status).toBe(201);
    expect((await answer(ben, q2, 'A')).status).toBe(201);
  });

  test('there is no question after the last one', async () => {
    const res = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ current_position: 3 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_MORE_QUESTIONS');
  });

  test('the leaderboard puts Ana first, and limit 500 is refused', async () => {
    const res = await request(app).get(`/api/v1/sessions/${code}/leaderboard`);
    expect(res.status).toBe(200);
    expect(res.body.data[0].nickname).toBe('Ana');
    expect(res.body.data[0].rank).toBe(1);
    expect((await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=500`)).status).toBe(400);
  });

  test('a set used by a game is frozen', async () => {
    const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(question('Too late?', 'A'));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('QUESTION_SET_FROZEN');
  });

  test('after the host closes the game, /results lists it with two completed players', async () => {
    expect((await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'completed' })).status).toBe(200);
    expect((await answer(ana, q2, 'A')).status).toBe(409);
    const res = await request(app).get('/api/v1/results').set('X-Hub-Key', process.env.HUB_API_KEY);
    const played = res.body.results.find((g) => String(g.session_code) === String(code));
    expect(played).toBeDefined();
    expect(played.players.filter((p) => p.completed)).toHaveLength(2);
  });
});