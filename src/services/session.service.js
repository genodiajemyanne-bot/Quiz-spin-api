const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const questionRepository = require('../repositories/question.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

// Rule: a join code is six digits and never starts with 0.
function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  return session;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

// Rule: only the owner of a question set (or an admin) may start a game from it.
async function create(questionSetId, user) {
  const questionSet = await questionSetRepository.findById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
  }
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');

  // A random code can already be in use. The UNIQUE rule on join_code tells us, and we try again.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        question_set_id: questionSet.question_set_id,
        join_code: randomCode(),
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_code_key') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

// Rule: which status may follow which.
const NEXT_STATUS = {
  waiting: ['active', 'completed'],
  active: ['completed'],
  completed: [],
};

async function loadOwned(code, user) {
  const session = await findOrFail(code);
  const questionSet = await questionSetRepository.findById(session.question_set_id);
  if (!isOwner(questionSet, user)) throw forbidden('This game belongs to another host.');
  return session;
}

async function changeStatus(code, status, user) {
  const session = await loadOwned(code, user);

  if (!NEXT_STATUS[session.status].includes(status)) {
    throw conflict('INVALID_STATUS_CHANGE', `A ${session.status} game cannot become ${status}.`);
  }
  const changes = { status };
  if (status === 'active') {
    // Rule: a game needs at least one question before it can start.
    const total = await questionRepository.countBySet(session.question_set_id);
    if (total < 1) throw conflict('NO_QUESTIONS', 'Add at least one question before starting the game.');
    changes.started_at = new Date();
    changes.current_position = 1;
    changes.question_started_at = new Date();
  }
  if (status === 'completed') changes.ended_at = new Date();
  return sessionRepository.update(session, changes);
}

// Rule: the host moves forward one question at a time, never skips, never goes back.
async function nextQuestion(code, position, user) {
  const session = await loadOwned(code, user);

  if (session.status !== 'active') {
    throw conflict('GAME_NOT_ACTIVE', 'Questions can only be changed while the game is active.');
  }
  if (position !== session.current_position + 1) {
    throw conflict('NOT_NEXT_QUESTION', `The next question is number ${session.current_position + 1}.`);
  }
  const total = await questionRepository.countBySet(session.question_set_id);
  if (position > total) {
    throw conflict('NO_MORE_QUESTIONS', `This game has only ${total} question(s). Close the game instead.`);
  }
  return sessionRepository.update(session, {
    current_position: position,
    question_started_at: new Date(),
  });
}

module.exports = { findOrFail, isOwner, create, changeStatus, nextQuestion };