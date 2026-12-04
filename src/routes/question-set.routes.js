// Maps a verb and URL to guards, rules and one controller. No logic here.
const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const questionRoutes = require('./question.routes');
const rules = require('../validators/question-set.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const uploadCover = require('../middlewares/upload-cover');

const router = Router();

router.use(requireUser('HOST')); // every endpoint in this file is for hosts

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:id', rules.readRules, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);

// One picture in the form field "cover" (PNG or JPEG, at most 1 MB).
router.put('/:id/cover', rules.idParam, validate, uploadCover, controller.uploadCover);

// The questions of a set: /question-sets/:id/questions
router.use('/:id/questions', questionRoutes);

module.exports = router;