// Reads the request, calls one service function, picks the status. No rules here.
const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { envelope } = require('../utils/paginate');

// The server decides the position: the place of the question in its set.
function toJson(question, position) {
  return {
    id: question.question_id,
    position,
    question_text: question.question_text,
    choice_a: question.choice_a,
    choice_b: question.choice_b,
    choice_c: question.choice_c,
    choice_d: question.choice_d,
    correct_choice: question.correct_choice,
    points: question.points,
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { page = 1, limit = 10 } = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionService.list(id, { page, limit }, req.user);
  const offset = (page - 1) * limit;
  res.status(200).json(envelope(rows.map((q, i) => toJson(q, offset + i + 1)), count, { page, limit }));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const { question, position } = await questionService.create(id, data, req.user);
  res.status(201).json(toJson(question, position));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const { question, position } = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json(toJson(question, position));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { list, create, update, remove, toJson };