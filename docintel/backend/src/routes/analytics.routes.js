const router = require('express').Router({ mergeParams: true });
const controller = require('../controllers/analytics.controller');
const { authenticate, requireWorkspaceMember, requireWorkspaceRole } = require('../middleware/auth');

router.get(
  '/',
  authenticate,
  requireWorkspaceMember,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  controller.getWorkspaceAnalytics
);

module.exports = router;
