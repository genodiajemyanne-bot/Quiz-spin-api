// The rules of playing a game: the current question, answers, scores and the leaderboard.
const { sequelize } = require('../models');
const sessionService = require('./session.service');
const scoring = require('./scoring');
const questionSetRepository = require('../repositories/question-set.repository');
const questionRepository = require('../repositories/question.repository');
const playerRepository = require('../repositories/player.repository');
const answerRepository = require('../repositories/answer.repository');
const { forbidden, conflict, notFound, badRequest } = require('../errors/app-error');

// Rule: only a running game has a current question, and only the host, an admin
// or a seated player may see it.
async function currentQuestion(code, user) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'active') throw conflict('GAME_NOT_ACTIVE', 'The game is not running.');

  const questionSet = await questionSetRepository.findById(session.question_set_id);
  if (!sessionService.isOwner(questionSet, user)) {
    const seat = await playerRepository.findSeat(session.session_id, user.user_id);
    if (!seat) throw forbidden('You have no seat in this game.');
  }

  const question = await questionRepository.findAtPosition(session.question_set_id, session.current_position);
  if (!question) throw notFound('QUESTION_NOT_FOUND', 'The current question does not exist.');
  const total = await questionRepository.countBySet(session.question_set_id);
  return { session, question, total };
}

// Rule: the checks run in this order: game running (409), caller seated (403),
// this is the current question (409), the choice exists on it (400).
// The SERVER measures the time and decides the points. A second answer to the same
// question is stopped by UNIQUE (player_id, question_id) and answers 409.
async function submitAnswer(code, { question_id: questionId, choice }, user) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'active') throw conflict('GAME_NOT_ACTIVE', 'The game is not running.');

  const seat = await playerRepository.findSeat(session.session_id, user.user_id);
  if (!seat) throw forbidden('You have no seat in this game.');

  const question = await questionRepository.findAtPosition(session.question_set_id, session.current_position);
  if (!question || question.question_id !== questionId) {
    throw conflict('NOT_CURRENT_QUESTION', 'That is not the question the game is on.');
  }
  if (!question[`choice_${choice.toLowerCase()}`]) {
    throw badRequest('INVALID_CHOICE', `Question ${questionId} has no choice ${choice}.`);
  }

  const elapsedMs = Date.now() - new Date(session.question_started_at).getTime();
  const isCorrect = choice === question.correct_choice;
  const points = scoring.pointsFor(question, isCorrect, elapsedMs);

  // The answer and the new score are saved together, or not at all.
  return sequelize.transaction(async (t) => {
    await answerRepository.create(
      {
        player_id: seat.player_id,
        question_id: question.question_id,
        submitted_choice: choice,
        is_correct: isCorrect,
        points_awarded: points,
      },
      { transaction: t }
    );
    if (points > 0) await playerRepository.addScore(seat, points, { transaction: t });
    await seat.reload({ transaction: t });
    return { question_id: question.question_id, is_correct: isCorrect, points_awarded: points, score: seat.score };
  });
}

// Rule: anyone may read the leaderboard. It shows nicknames and scores only.
async function leaderboard(code, limit) {
  const session = await sessionService.findOrFail(code);
  const players = await playerRepository.findAllBySession(session.session_id);
  const ranked = scoring.rankByScore(players.map((p) => ({ nickname: p.nickname, score: p.score })));
  return { rows: ranked.slice(0, limit), total: ranked.length };
}

module.exports = { currentQuestion, submitAnswer, leaderboard };