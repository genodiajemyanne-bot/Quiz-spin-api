// The only file that queries the question_sets table. No decisions here.
const { Op } = require('sequelize');
const { QuestionSet, Question } = require('../models');

function findAllByHost(hostId) {
  return QuestionSet.findAll({ where: { host_id: hostId }, order: [['question_set_id', 'ASC']] });
}

// One page of a host's sets, plus the total number of matching rows.
// q is a search word for the title. It is passed as a value, never glued into the SQL.
function findPageByHost(hostId, { limit, offset, sort, order, q }) {
  const where = { host_id: hostId };
  if (q) {
    // Escape % and _ so the search word is plain text, not a pattern.
    where.title = { [Op.iLike]: `%${q.replace(/[\\%_]/g, '\\$&')}%` };
  }
  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()]],
    limit,
    offset,
  });
}

// With withQuestions, the set and ALL its questions come back in ONE query (eager loading),
// not one query per question (the N+1 problem).
function findById(id, { withQuestions = false } = {}) {
  if (!withQuestions) return QuestionSet.findByPk(id); // a row, or null
  return QuestionSet.findByPk(id, {
    include: [{ model: Question, as: 'questions' }],
    order: [[{ model: Question, as: 'questions' }, 'question_id', 'ASC']],
  });
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = { findAllByHost, findPageByHost, findById, create, update, remove };