const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/db');
const { success, ApiError } = require('../utils/apiResponse');
const { recordAudit } = require('../services/auditLog.service');
const { sendEmail } = require('../services/email.service');
const env = require('../config/env');

function slugify(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'workspace';
}

// GET /api/workspaces  (workspaces the caller belongs to)
async function listMyWorkspaces(req, res) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: req.user.id },
    include: { workspace: true },
    orderBy: { joinedAt: 'asc' },
  });
  return success(res, 200, 'Workspaces fetched', memberships.map((m) => ({ ...m.workspace, myRole: m.role })));
}

// POST /api/workspaces  (create an additional workspace)
async function createWorkspace(req, res) {
  const { name } = req.body;
  let slug = slugify(name);
  if (await prisma.workspace.findUnique({ where: { slug } })) slug = `${slug}-${uuidv4().slice(0, 6)}`;

  const workspace = await prisma.workspace.create({
    data: { name, slug, members: { create: { userId: req.user.id, role: 'OWNER' } } },
  });

  await recordAudit({ workspaceId: workspace.id, userId: req.user.id, action: 'WORKSPACE_CREATED', entityType: 'Workspace', entityId: workspace.id });
  return success(res, 201, 'Workspace created', { ...workspace, myRole: 'OWNER' });
}

// GET /api/workspaces/:workspaceId
async function getWorkspace(req, res) {
  const workspace = await prisma.workspace.findUnique({ where: { id: req.params.workspaceId } });
  if (!workspace) throw new ApiError(404, 'Workspace not found');
  return success(res, 200, 'Workspace fetched', { ...workspace, myRole: req.membership.role });
}

// PUT /api/workspaces/:workspaceId  (OWNER/ADMIN, or platform admin)
async function updateWorkspace(req, res) {
  const workspace = await prisma.workspace.update({ where: { id: req.params.workspaceId }, data: req.body });
  await recordAudit({ workspaceId: workspace.id, userId: req.user.id, action: 'WORKSPACE_UPDATED', entityType: 'Workspace', entityId: workspace.id });
  return success(res, 200, 'Workspace updated', workspace);
}

// GET /api/workspaces/:workspaceId/members
async function listMembers(req, res) {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId: req.params.workspaceId },
    include: { user: { select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true } } },
    orderBy: { joinedAt: 'asc' },
  });
  return success(res, 200, 'Members fetched', members);
}

// POST /api/workspaces/:workspaceId/invitations  (OWNER/ADMIN)
async function inviteMember(req, res) {
  const { workspaceId } = req.params;
  const { email, role } = req.body;

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    const alreadyMember = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: existingUser.id } },
    });
    if (alreadyMember) throw new ApiError(409, 'This person is already a member of the workspace');
  }

  const token = uuidv4();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 days

  const invitation = await prisma.invitation.create({
    data: { workspaceId, email, role, token, expiresAt, invitedById: req.user.id },
  });

  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  const inviteUrl = `${env.clientUrl}/invitations/${token}`;
  await sendEmail({
    to: email,
    subject: `You've been invited to join ${workspace.name} on DocIntel`,
    html: `<p>You've been invited to join <strong>${workspace.name}</strong> as ${role.toLowerCase()}. <a href="${inviteUrl}">Accept invitation</a></p>`,
  });

  await recordAudit({ workspaceId, userId: req.user.id, action: 'MEMBER_INVITED', entityType: 'Invitation', entityId: invitation.id, details: { email, role } });

  return success(res, 201, 'Invitation sent', invitation);
}

// GET /api/invitations/:token  (public: view invitation details before accepting)
async function getInvitation(req, res) {
  const invitation = await prisma.invitation.findUnique({
    where: { token: req.params.token },
    include: { workspace: true },
  });
  if (!invitation) throw new ApiError(404, 'Invitation not found');
  if (invitation.status !== 'PENDING' || invitation.expiresAt < new Date()) {
    throw new ApiError(410, 'This invitation is no longer valid');
  }
  return success(res, 200, 'Invitation fetched', invitation);
}

// POST /api/invitations/:token/accept  (authenticated)
async function acceptInvitation(req, res) {
  const invitation = await prisma.invitation.findUnique({ where: { token: req.params.token } });
  if (!invitation) throw new ApiError(404, 'Invitation not found');
  if (invitation.status !== 'PENDING' || invitation.expiresAt < new Date()) {
    throw new ApiError(410, 'This invitation is no longer valid');
  }
  if (invitation.email.toLowerCase() !== req.user.email.toLowerCase()) {
    throw new ApiError(403, 'This invitation was sent to a different email address');
  }

  await prisma.$transaction([
    prisma.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: invitation.workspaceId, userId: req.user.id } },
      update: { role: invitation.role },
      create: { workspaceId: invitation.workspaceId, userId: req.user.id, role: invitation.role },
    }),
    prisma.invitation.update({ where: { id: invitation.id }, data: { status: 'ACCEPTED' } }),
  ]);

  await recordAudit({ workspaceId: invitation.workspaceId, userId: req.user.id, action: 'INVITATION_ACCEPTED', entityType: 'Invitation', entityId: invitation.id });
  return success(res, 200, 'Invitation accepted');
}

// PUT /api/workspaces/:workspaceId/members/:memberId  (OWNER/ADMIN: change role)
async function updateMemberRole(req, res) {
  const { workspaceId, memberId } = req.params;
  const { role } = req.body;

  const member = await prisma.workspaceMember.findUnique({ where: { id: memberId } });
  if (!member || member.workspaceId !== workspaceId) throw new ApiError(404, 'Member not found');
  if (member.role === 'OWNER' && role !== 'OWNER') {
    const ownerCount = await prisma.workspaceMember.count({ where: { workspaceId, role: 'OWNER' } });
    if (ownerCount <= 1) throw new ApiError(422, 'A workspace must have at least one owner');
  }

  const updated = await prisma.workspaceMember.update({ where: { id: memberId }, data: { role } });
  await recordAudit({ workspaceId, userId: req.user.id, action: 'MEMBER_ROLE_UPDATED', entityType: 'WorkspaceMember', entityId: memberId, details: { role } });
  return success(res, 200, 'Member role updated', updated);
}

// DELETE /api/workspaces/:workspaceId/members/:memberId  (OWNER/ADMIN: remove)
async function removeMember(req, res) {
  const { workspaceId, memberId } = req.params;
  const member = await prisma.workspaceMember.findUnique({ where: { id: memberId } });
  if (!member || member.workspaceId !== workspaceId) throw new ApiError(404, 'Member not found');

  if (member.role === 'OWNER') {
    const ownerCount = await prisma.workspaceMember.count({ where: { workspaceId, role: 'OWNER' } });
    if (ownerCount <= 1) throw new ApiError(422, 'A workspace must have at least one owner');
  }

  await prisma.workspaceMember.delete({ where: { id: memberId } });
  await recordAudit({ workspaceId, userId: req.user.id, action: 'MEMBER_REMOVED', entityType: 'WorkspaceMember', entityId: memberId });
  return success(res, 200, 'Member removed');
}

module.exports = {
  listMyWorkspaces, createWorkspace, getWorkspace, updateWorkspace,
  listMembers, inviteMember, getInvitation, acceptInvitation, updateMemberRole, removeMember,
};
