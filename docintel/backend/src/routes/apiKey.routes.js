const router = require('express').Router({ mergeParams: true });
const controller = require('../controllers/apiKey.controller');
const { authenticate, requireWorkspaceMember, requireWorkspaceRole } = require('../middleware/auth');

router.use(authenticate, requireWorkspaceMember, requireWorkspaceRole('OWNER', 'ADMIN'));

router.get('/', controller.listApiKeys);
router.post('/', controller.createApiKey);
router.delete('/:keyId', controller.revokeApiKey);

module.exports = router;
