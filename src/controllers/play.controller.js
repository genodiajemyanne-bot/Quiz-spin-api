// Reads the request, calls one service function, picks the status. No rules here.
const { matchedData } = require('express-validator');
const playService = require('../services/play.service');
const { envelope } = require('../utils/paginate');
const game = require('../config/game');

const LETTERS = ['A', 'B', 'C', 'D'];

// What a player may see of a question. NEVER correct_choice.
function questionToJson(question, session, total) {
  const choices = {};
  for (const letter of LETTERS) {
    const text = question[`choice_${letter.toLowerCase()}`];
    if (text) choices[letter] = text;
  }
  return {
    position: session.current_position,
    total,
    question_id: question.question_id,
    question_text: question.question_text,
    choices,
    points: question.points,
    time_limit_seconds: game.QUESTION_TIME_LIMIT_SECONDS,
    question_started_at: session.question_started_at,
  };
}

async function question(req, res) {
  const { code } = matchedData(req);
  const { session, question: current, total } = await playService.currentQuestion(code, req.user);
  res.status(200).json(questionToJson(current, session, total));
}

async function answer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const body = matchedData(req, { locations: ['body'] });
  const result = await playService.submitAnswer(code, body, req.user);
  res.status(201).json(result);
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { limit = 10 } = matchedData(req, { locations: ['query'] });
  const { rows, total } = await playService.leaderboard(code, limit);
  res.status(200).json(envelope(rows, total, { page: 1, limit }));
}

module.exports = { question, answer, leaderboard };