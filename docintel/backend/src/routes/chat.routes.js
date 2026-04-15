const router = require('express').Router({ mergeParams: true });
const controller = require('../controllers/chat.controller');
const validate = require('../middleware/validate');
const { authenticate, requireWorkspaceMember, requireWorkspaceRole } = require('../middleware/auth');
const { enforceMonthlyQuota } = require('../middleware/quota');
const { createConversationSchema, sendMessageSchema } = require('../validators/chat.validator');

router.use(authenticate, requireWorkspaceMember);

router.get('/', controller.listConversations);
router.post('/', requireWorkspaceRole('OWNER', 'ADMIN', 'MEMBER', 'VIEWER'), validate(createConversationSchema), controller.createConversation);
router.get('/:conversationId', controller.getConversation);
router.delete('/:conversationId', controller.deleteConversation);
router.post(
  '/:conversationId/messages',
  requireWorkspaceRole('OWNER', 'ADMIN', 'MEMBER', 'VIEWER'),
  enforceMonthlyQuota('CHAT_MESSAGE', 'monthlyChatMessageQuota'),
  validate(sendMessageSchema),
  controller.sendMessage
);

module.exports = router;
