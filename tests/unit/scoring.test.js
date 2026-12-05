// UNIT tests of the scoring rule. pointsFor is a pure function: no database needed.
const { pointsFor, rankByScore } = require('../../src/services/scoring');

const question = { points: 1000 };

test('a correct answer at once earns almost all the points', () => {
  expect(pointsFor(question, true, 0)).toBe(1000);
});

test('a correct answer after 10 of 20 seconds earns 750 points', () => {
  expect(pointsFor(question, true, 10000)).toBe(750);
});

test('a correct answer at the last second earns half the points', () => {
  expect(pointsFor(question, true, 20000)).toBe(500);
});

test('a wrong answer earns 0 points', () => {
  expect(pointsFor(question, false, 1000)).toBe(0);
});

test('a correct answer after the time limit earns 0 points', () => {
  expect(pointsFor(question, true, 20001)).toBe(0);
});

test('equal scores share a rank and the next rank is skipped', () => {
  const ranked = rankByScore([
    { nickname: 'Dale', score: 300 },
    { nickname: 'Ana', score: 900 },
    { nickname: 'Pao', score: 300 },
    { nickname: 'Zed', score: 100 },
  ]);
  expect(ranked.map((p) => [p.nickname, p.rank])).toEqual([['Ana', 1], ['Dale', 2], ['Pao', 2], ['Zed', 4]]);
});