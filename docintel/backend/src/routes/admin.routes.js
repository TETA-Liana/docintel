const router = require('express').Router();
const adminController = require('../controllers/admin.controller');
const analyticsController = require('../controllers/analytics.controller');
const { authenticate, requirePlatformAdmin } = require('../middleware/auth');

router.use(authenticate, requirePlatformAdmin);

router.get('/workspaces', adminController.listAllWorkspaces);
router.get('/users', adminController.listAllUsers);
router.patch('/users/:userId/status', adminController.setUserStatus);
router.get('/audit-logs', adminController.listAuditLogs);
router.get('/analytics', analyticsController.getPlatformAnalytics);

module.exports = router;
