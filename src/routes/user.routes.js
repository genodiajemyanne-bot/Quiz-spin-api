const { Router } = require('express');
const userController = require('../controllers/user.controller');
const rules = require('../validators/user.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

// Only an ADMIN may look at or change accounts.
router.use(requireUser('ADMIN'));

router.get('/', rules.listRules, validate, userController.list);
router.patch('/:id/role', rules.changeRoleRules, validate, userController.changeRole);

module.exports = router;