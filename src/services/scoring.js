// Pure functions: no database, no request. They are easy to unit-test (M4).
const game = require('../config/game');

// The server decides the score. points = round(base x (1 - elapsed / (2 x limit))).
// A wrong or late answer earns 0. Example: base 1000, limit 20 s, correct at 10 s -> 750.
function pointsFor(question, isCorrect, elapsedMs, limitSeconds = game.QUESTION_TIME_LIMIT_SECONDS) {
  const limitMs = limitSeconds * 1000;
  if (!isCorrect || elapsedMs > limitMs) return 0;
  const elapsed = Math.max(0, elapsedMs);
  return Math.round(question.points * (1 - elapsed / (2 * limitMs)));
}

// Highest score first. Players with the same score share a rank: 1, 2, 2, 4.
function rankByScore(players) {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
  let rank = 0;
  let previous = null;
  return sorted.map((player, index) => {
    if (player.score !== previous) {
      rank = index + 1;
      previous = player.score;
    }
    return { rank, nickname: player.nickname, score: player.score };
  });
}

module.exports = { pointsFor, rankByScore };