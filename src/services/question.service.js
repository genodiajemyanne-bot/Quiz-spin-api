// The rules for questions: who may do what, and when a set is frozen.
const { sequelize } = require('../models');
const questionRepository = require('../repositories/question.repository');
const questionSetService = require('./question-set.service');
const { toOffset } = require('../utils/paginate');
const { notFound, conflict } = require('../errors/app-error');

// Rule: a question set that was used by a game is frozen.
async function assertNotFrozen(setId, options) {
  const games = await questionRepository.countGamesUsingSet(setId, options);
  if (games > 0) {
    throw conflict(
      'QUESTION_SET_FROZEN',
      'This question set was used in a game, so its questions can no longer be changed.'
    );
  }
}

async function findOrFail(setId, questionId, options) {
  const question = await questionRepository.findInSet(setId, questionId, options);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `Question set ${setId} has no question with the id ${questionId}.`);
  }
  return question;
}

// Rule: only the owner of the set may see its questions (get() answers 404 or 403 otherwise).
async function list(setId, { page = 1, limit = 10 } = {}, user) {
  await questionSetService.get(setId, user);
  return questionRepository.findPageBySet(setId, toOffset({ page, limit }));
}

// Rule: the set row is locked, checked and then written, all in one transaction.
async function create(setId, data, user) {
  await questionSetService.get(setId, user);
  return sequelize.transaction(async (t) => {
    await questionRepository.lockSet(setId, t);
    await assertNotFrozen(setId, { transaction: t });
    const question = await questionRepository.create({ ...data, question_set_id: setId }, { transaction: t });
    const position = await questionRepository.positionOf(question, { transaction: t });
    return { question, position };
  });
}

async function update(setId, questionId, changes, user) {
  await questionSetService.get(setId, user);
  return sequelize.transaction(async (t) => {
    await questionRepository.lockSet(setId, t);
    await assertNotFrozen(setId, { transaction: t });
    const question = await findOrFail(setId, questionId, { transaction: t });
    await questionRepository.update(question, changes, { transaction: t });
    const position = await questionRepository.positionOf(question, { transaction: t });
    return { question, position };
  });
}

async function remove(setId, questionId, user) {
  await questionSetService.get(setId, user);
  await sequelize.transaction(async (t) => {
    await questionRepository.lockSet(setId, t);
    await assertNotFrozen(setId, { transaction: t });
    const question = await findOrFail(setId, questionId, { transaction: t });
    await questionRepository.remove(question, { transaction: t });
  });
}

module.exports = { list, create, update, remove };