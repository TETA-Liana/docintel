const router = require('express').Router();
const controller = require('../controllers/workspace.controller');
const { authenticate } = require('../middleware/auth');

router.get('/:token', controller.getInvitation);
router.post('/:token/accept', authenticate, controller.acceptInvitation);

module.exports = router;
