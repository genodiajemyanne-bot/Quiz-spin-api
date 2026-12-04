// What a well-formed question-set request looks like. Never asks the database.
const { body, param, query } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const idParam = param('id')
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const title = () => body('title')
  .exists({ values: 'null' }).withMessage('title is required')
  .bail()
  .isString().withMessage('title must be text')
  .bail()
  .trim()
  .isLength({ min: 3, max: 100 }).withMessage('title must be 3 to 100 characters long');

const description = () => body('description')
  .optional({ values: 'null' })
  .isString().withMessage('description must be text')
  .bail()
  .trim()
  .isLength({ max: 500 }).withMessage('description must be at most 500 characters long');

const createRules = [title(), description()];

const updateRules = [
  idParam,
  title().optional(),
  description(),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((key) => ['title', 'description'].includes(key))) {
      throw new Error('send at least one of: title, description');
    }
    return true;
  }),
];

// ?page, ?limit, ?sort, ?order and the search word ?q for the list.
// sort may only name one of these columns, never anything else.
const listRules = [
  ...pageRules,
  ...sortRules(['question_set_id', 'title', 'created_at']),
  query('q')
    .optional()
    .isString().withMessage('q must be text')
    .bail()
    .trim()
    .isLength({ max: 100 }).withMessage('q must be at most 100 characters long'),
];

// Read one set. ?include=questions loads its questions too.
const readRules = [
  idParam,
  query('include').optional().isIn(['questions']).withMessage('include must be: questions'),
];

module.exports = { idParam, createRules, updateRules, listRules, readRules };