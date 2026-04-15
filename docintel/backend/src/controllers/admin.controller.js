const prisma = require('../config/db');
const { success, ApiError } = require('../utils/apiResponse');
const { recordAudit } = require('../services/auditLog.service');

// GET /api/admin/workspaces  (platform admin: list every workspace)
async function listAllWorkspaces(req, res) {
  const { search, page = '1', pageSize = '20' } = req.query;
  const where = search ? { name: { contains: search, mode: 'insensitive' } } : {};

  const take = Math.min(parseInt(pageSize, 10) || 20, 100);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * take;

  const [workspaces, total] = await Promise.all([
    prisma.workspace.findMany({
      where,
      include: { _count: { select: { members: true, documents: true, conversations: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.workspace.count({ where }),
  ]);

  return success(res, 200, 'Workspaces fetched', workspaces, {
    total, page: Number(page), pageSize: take, totalPages: Math.ceil(total / take),
  });
}

// GET /api/admin/users  (platform admin: list every user)
async function listAllUsers(req, res) {
  const { search, page = '1', pageSize = '20' } = req.query;
  const where = search
    ? { OR: [{ email: { contains: search, mode: 'insensitive' } }, { name: { contains: search, mode: 'insensitive' } }] }
    : {};

  const take = Math.min(parseInt(pageSize, 10) || 20, 100);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * take;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true, email: true, name: true, platformRole: true, isActive: true, lastLoginAt: true, createdAt: true,
        memberships: { include: { workspace: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.user.count({ where }),
  ]);

  return success(res, 200, 'Users fetched', users, {
    total, page: Number(page), pageSize: take, totalPages: Math.ceil(total / take),
  });
}

// PATCH /api/admin/users/:userId/status
async function setUserStatus(req, res) {
  const { isActive } = req.body;
  const user = await prisma.user.update({ where: { id: req.params.userId }, data: { isActive: !!isActive } });
  await recordAudit({ userId: req.user.id, action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', entityType: 'User', entityId: user.id });
  const { passwordHash, ...safe } = user;
  return success(res, 200, 'User status updated', safe);
}

// GET /api/admin/audit-logs  (platform-wide)
async function listAuditLogs(req, res) {
  const { workspaceId, action, page = '1', pageSize = '30' } = req.query;
  const where = {};
  if (workspaceId) where.workspaceId = workspaceId;
  if (action) where.action = action;

  const take = Math.min(parseInt(pageSize, 10) || 30, 100);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * take;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { email: true } }, workspace: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return success(res, 200, 'Audit logs fetched', logs, {
    total, page: Number(page), pageSize: take, totalPages: Math.ceil(total / take),
  });
}

module.exports = { listAllWorkspaces, listAllUsers, setUserStatus, listAuditLogs };
