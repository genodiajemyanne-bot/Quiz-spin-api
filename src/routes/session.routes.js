const { Router } = require('express');
const sessionController = require('../controllers/session.controller');
const playerController = require('../controllers/player.controller');
const playController = require('../controllers/play.controller');
const rules = require('../validators/session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.post('/', requireUser('HOST', 'ADMIN'), rules.createRules, validate, sessionController.create);
router.get('/:code', rules.codeParam, validate, sessionController.get);
router.patch('/:code', requireUser('HOST', 'ADMIN'), rules.statusRules, validate, sessionController.changeStatus);

// The question the game is on now (never the correct answer).
router.get('/:code/question', requireUser(), rules.codeParam, validate, playController.question);

// Answers carry only question_id and choice. The server decides the time and the score.
router.post('/:code/answers', requireUser(), rules.answerRules, validate, playController.answer);

// Anyone may read the leaderboard: nicknames and scores only.
router.get('/:code/leaderboard', rules.leaderboardRules, validate, playController.leaderboard);

// Players are a part of a session, so their URLs sit under it.
router.post('/:code/players', requireUser(), rules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.codeParam, validate, playerController.list);

module.exports = router;