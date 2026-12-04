// Reads the request, calls one service function, picks the status. No rules here.
const { matchedData } = require('express-validator');
const questionSetService = require('../services/question-set.service');
const { toJson: questionToJson } = require('./question.controller');
const { envelope } = require('../utils/paginate');

function toJson(questionSet) {
  return {
    id: questionSet.question_set_id,
    title: questionSet.title,
    description: questionSet.description,
    host_id: questionSet.host_id,
    cover_path: questionSet.cover_path,
    created_at: questionSet.created_at,
  };
}

// Answers { data: [...], meta: { page, limit, total, pages } }. An empty list is still 200.
async function list(req, res) {
  const query = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionSetService.list(req.user, query);
  const { page = 1, limit = 10 } = query;
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}

async function get(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const { include } = matchedData(req, { locations: ['query'] });
  const questionSet = await questionSetService.get(id, req.user, { include });
  const json = toJson(questionSet);
  if (include === 'questions') {
    json.questions = questionSet.questions.map((question, index) => questionToJson(question, index + 1));
  }
  res.status(200).json(json);
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.create(data, req.user);
  res.status(201).json(toJson(questionSet));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.update(id, changes, req.user);
  res.status(200).json(toJson(questionSet));
}

async function remove(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  await questionSetService.remove(id, req.user);
  res.status(204).end();
}

// PUT /question-sets/:id/cover. The picture was already saved by the upload middleware.
async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const questionSet = await questionSetService.setCover(id, req.file, req.user);
  res.status(200).json(toJson(questionSet));
}

module.exports = { list, get, create, update, remove, uploadCover };