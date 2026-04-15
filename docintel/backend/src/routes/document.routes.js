const router = require('express').Router({ mergeParams: true });
const controller = require('../controllers/document.controller');
const upload = require('../config/multer');
const { authenticate, requireWorkspaceMember, requireWorkspaceRole } = require('../middleware/auth');
const { enforceMonthlyQuota } = require('../middleware/quota');

router.use(authenticate, requireWorkspaceMember);

router.get('/', controller.listDocuments);
router.post(
  '/',
  requireWorkspaceRole('OWNER', 'ADMIN', 'MEMBER'),
  enforceMonthlyQuota('DOCUMENT_UPLOAD', 'monthlyDocumentQuota'),
  upload.single('file'),
  controller.uploadDocument
);
router.get('/:documentId', controller.getDocument);
router.get('/:documentId/chunks', controller.getDocumentChunks);
router.post('/:documentId/reprocess', requireWorkspaceRole('OWNER', 'ADMIN', 'MEMBER'), controller.reprocessDocument);
router.delete('/:documentId', requireWorkspaceRole('OWNER', 'ADMIN', 'MEMBER'), controller.deleteDocument);

module.exports = router;
