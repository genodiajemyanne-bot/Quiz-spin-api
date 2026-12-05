const { Player } = require('../models');

// The seat of one account in one session, or null. This one query is the rejoin rule.
function findSeat(sessionId, userId) {
  return Player.findOne({ where: { session_id: sessionId, user_id: userId } });
}
function findAllBySession(sessionId) {
  return Player.findAll({ where: { session_id: sessionId }, order: [['player_id', 'ASC']] });
}
function create(data) {
  return Player.create(data);
}

// Adds points with SQL "score = score + n", so two answers at once never lose points.
function addScore(player, points, options = {}) {
  return player.increment('score', { by: points, ...options });
}

module.exports = { findSeat, findAllBySession, create, addScore };