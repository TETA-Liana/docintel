const router = require('express').Router();
const controller = require('../controllers/workspace.controller');
const validate = require('../middleware/validate');
const { authenticate, requireWorkspaceMember, requireWorkspaceRole } = require('../middleware/auth');
const {
  createWorkspaceSchema, updateWorkspaceSchema, inviteMemberSchema, updateMemberRoleSchema,
} = require('../validators/workspace.validator');

router.use(authenticate);

router.get('/', controller.listMyWorkspaces);
router.post('/', validate(createWorkspaceSchema), controller.createWorkspace);

router.get('/:workspaceId', requireWorkspaceMember, controller.getWorkspace);
router.put(
  '/:workspaceId',
  requireWorkspaceMember,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  validate(updateWorkspaceSchema),
  controller.updateWorkspace
);

router.get('/:workspaceId/members', requireWorkspaceMember, controller.listMembers);
router.post(
  '/:workspaceId/invitations',
  requireWorkspaceMember,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  validate(inviteMemberSchema),
  controller.inviteMember
);
router.put(
  '/:workspaceId/members/:memberId',
  requireWorkspaceMember,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  validate(updateMemberRoleSchema),
  controller.updateMemberRole
);
router.delete(
  '/:workspaceId/members/:memberId',
  requireWorkspaceMember,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  controller.removeMember
);

module.exports = router;
