const { body, param, query } = require('express-validator');

// A join code is six digits and does not start with 0.
const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');

const createRules = [
  body('question_set_id')
    .exists().withMessage('question_set_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_set_id must be a positive whole number')
    .toInt(),
];

// A client may change the status OR move to another question, never both at once.
// The service decides if the change is allowed.
const statusRules = [
  codeParam,
  body('status')
    .optional()
    .isIn(['active', 'completed']).withMessage('status must be active or completed'),
  body('current_position')
    .optional()
    .isInt({ min: 1 }).withMessage('current_position must be a positive whole number')
    .toInt(),
  body().custom((payload) => {
    const sent = ['status', 'current_position'].filter((key) => key in (payload || {}));
    if (sent.length !== 1) throw new Error('send exactly one of: status, current_position');
    return true;
  }),
];

// nickname VARCHAR(24) NOT NULL
const joinRules = [
  codeParam,
  body('nickname')
    .exists().withMessage('nickname is required')
    .bail()
    .isString().withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 24 }).withMessage('nickname must be 2 to 24 characters long'),
];

// An answer carries ONLY the question and the choice. Time and score are decided by the server.
const answerRules = [
  codeParam,
  body('question_id')
    .exists().withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice')
    .exists().withMessage('choice is required')
    .bail()
    .isString().withMessage('choice must be one letter: A, B, C or D')
    .bail()
    .trim()
    .toUpperCase()
    .isIn(['A', 'B', 'C', 'D']).withMessage('choice must be one of: A, B, C, D'),
];

const leaderboardRules = [
  codeParam,
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50')
    .toInt(),
];

module.exports = { codeParam, createRules, statusRules, joinRules, answerRules, leaderboardRules };