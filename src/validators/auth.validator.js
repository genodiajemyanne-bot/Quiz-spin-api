const { body } = require('express-validator');

const schoolId = body('school_id')
  .trim()
  .matches(/^\d{4}-\d{4}$/)
  .withMessage('school_id must look like 2099-0001');

const password = body('password')
  .isString()
  .withMessage('password is required')
  .bail()
  .isLength({ min: 8, max: 72 })
  .withMessage('password must be 8 to 72 characters')
  .matches(/[A-Za-z]/)
  .withMessage('password must contain a letter')
  .matches(/\d/)
  .withMessage('password must contain a number');

// There is no rule for "role" on purpose. matchedData() drops it,
// so nobody can register themselves as a HOST or ADMIN.
const registerRules = [
  schoolId,
  body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('full_name must be 2 to 100 characters'),
  body('email').trim().isEmail().withMessage('email must be a valid email address').normalizeEmail(),
  password,
];

const loginRules = [
  schoolId,
  body('password').isString().notEmpty().withMessage('password is required'),
];

const roleRules = [
  body('role').isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST or ADMIN'),
];

module.exports = { registerRules, loginRules, roleRules };