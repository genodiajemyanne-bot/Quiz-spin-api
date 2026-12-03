const { param } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');
const { roleRules } = require('./auth.validator');

// sort may only name these columns, never password_hash.
const listRules = [...pageRules, ...sortRules(['user_id', 'school_id', 'full_name', 'created_at'])];

const idParam = [param('id').isInt({ min: 1 }).withMessage('id must be a whole number from 1').toInt()];

const changeRoleRules = [...idParam, ...roleRules];

module.exports = { listRules, changeRoleRules };