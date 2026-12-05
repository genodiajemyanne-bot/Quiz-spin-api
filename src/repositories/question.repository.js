// The only file that queries the questions table (and counts games). No decisions here.
const { Op } = require('sequelize');
const { Question, QuestionSet, GameSession } = require('../models');

function findPageBySet(setId, { limit, offset }) {
  return Question.findAndCountAll({
    where: { question_set_id: setId },
    order: [['question_id', 'ASC']],
    limit,
    offset,
  });
}

function findInSet(setId, questionId, options = {}) {
  return Question.findOne({ where: { question_set_id: setId, question_id: questionId }, ...options });
}

function create(data, options = {}) {
  return Question.create(data, options);
}

function update(question, changes, options = {}) {
  return question.update(changes, options);
}

function remove(question, options = {}) {
  return question.destroy(options);
}

function countGamesUsingSet(setId, options = {}) {
  return GameSession.count({ where: { question_set_id: setId }, ...options });
}

// Locks the set's row until the transaction ends, so a game cannot start in between.
function lockSet(setId, transaction) {
  return QuestionSet.findByPk(setId, { transaction, lock: transaction.LOCK.UPDATE });
}

// The position of a question is its place in the set: 1, 2, 3... in the order they were added.
function positionOf(question, options = {}) {
  return Question.count({
    where: { question_set_id: question.question_set_id, question_id: { [Op.lte]: question.question_id } },
    ...options,
  });
}

// How many questions a set has.
function countBySet(setId, options = {}) {
  return Question.count({ where: { question_set_id: setId }, ...options });
}

// The question at place 1, 2, 3... of a set (or null).
function findAtPosition(setId, position, options = {}) {
  return Question.findOne({
    where: { question_set_id: setId },
    order: [['question_id', 'ASC']],
    offset: position - 1,
    ...options,
  });
}

module.exports = {
  findPageBySet,
  findInSet,
  create,
  update,
  remove,
  countGamesUsingSet,
  lockSet,
  positionOf,
  countBySet,
  findAtPosition,
};