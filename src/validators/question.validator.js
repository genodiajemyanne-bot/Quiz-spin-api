// What a well-formed question request looks like. Never asks the database.
const { body, param } = require('express-validator');
const { pageRules } = require('./list.validator');

const setIdParam = param('id')
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

const LETTERS = ['A', 'B', 'C', 'D'];
const CHOICE_FIELDS = ['choice_a', 'choice_b', 'choice_c', 'choice_d', 'correct_choice'];

const isEmpty = (value) => value === undefined || value === null || String(value).trim() === '';

// A required field on create, an optional one on update.
function field(name, required) {
  const chain = body(name);
  return required
    ? chain.exists({ values: 'null' }).withMessage(`${name} is required`).bail()
    : chain.optional();
}

const questionText = (required) =>
  field('question_text', required)
    .isString().withMessage('question_text must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 500 }).withMessage('question_text must be 3 to 500 characters long');

const requiredChoice = (name, required) =>
  field(name, required)
    .isString().withMessage(`${name} must be text`)
    .bail()
    .trim()
    .isLength({ min: 1, max: 255 }).withMessage(`${name} must be 1 to 255 characters long`);

const optionalChoice = (name) =>
  body(name)
    .optional({ values: 'null' })
    .isString().withMessage(`${name} must be text`)
    .bail()
    .trim()
    .isLength({ max: 255 }).withMessage(`${name} must be at most 255 characters long`);

const correctChoice = (required) =>
  field('correct_choice', required)
    .isString().withMessage('correct_choice must be one letter: A, B, C or D')
    .bail()
    .trim()
    .toUpperCase()
    .isIn(LETTERS).withMessage('correct_choice must be exactly one of: A, B, C, D');

const points = () =>
  body('points')
    .optional()
    .isInt({ min: 0, max: 1000 }).withMessage('points must be a whole number from 0 to 1000')
    .toInt();

// Exactly one correct choice: the letter must name a choice that has text.
function choicesAreConsistent(payload) {
  const sent = payload || {};
  if (!CHOICE_FIELDS.some((key) => key in sent)) return true; // nothing about choices was sent
  for (const key of ['choice_a', 'choice_b', 'correct_choice']) {
    if (isEmpty(sent[key])) {
      throw new Error(`to set the choices, send choice_a, choice_b and correct_choice together (missing ${key})`);
    }
  }
  const letter = String(sent.correct_choice).trim().toUpperCase();
  if (!LETTERS.includes(letter)) return true; // the correct_choice rule reports this one
  const key = `choice_${letter.toLowerCase()}`;
  if (isEmpty(sent[key])) throw new Error(`correct_choice is ${letter}, but ${key} is empty`);
  return true;
}

const listRules = [setIdParam, ...pageRules];

const createRules = [
  setIdParam,
  questionText(true),
  requiredChoice('choice_a', true),
  requiredChoice('choice_b', true),
  optionalChoice('choice_c'),
  optionalChoice('choice_d'),
  correctChoice(true),
  points(),
  body().custom(choicesAreConsistent),
];

const updateRules = [
  setIdParam,
  questionIdParam,
  questionText(false),
  requiredChoice('choice_a', false),
  requiredChoice('choice_b', false),
  optionalChoice('choice_c'),
  optionalChoice('choice_d'),
  correctChoice(false),
  points(),
  body().custom((payload) => {
    const sent = Object.keys(payload || {});
    if (!sent.some((key) => ['question_text', 'points', ...CHOICE_FIELDS].includes(key))) {
      throw new Error('send at least one of: question_text, points, or the choices');
    }
    return true;
  }),
  body().custom(choicesAreConsistent),
];

const idParams = [setIdParam, questionIdParam];

module.exports = { listRules, createRules, updateRules, idParams };