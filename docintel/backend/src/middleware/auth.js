const { verifyAccessToken } = require('../utils/jwt');
const { failure } = require('../utils/apiResponse');
const prisma = require('../config/db');

// Verifies the JWT and attaches { id, email, platformRole } to req.user.
async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return failure(res, 401, 'Authentication required');
  }
  const token = header.split(' ')[1];
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    return failure(res, 401, 'Invalid or expired token');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) return failure(res, 401, 'User no longer exists');
  if (!user.isActive) return failure(res, 403, 'Account is deactivated');

  req.user = { id: user.id, email: user.email, platformRole: user.platformRole };
  next();
}

// Guards routes to platform-level admins (cross-workspace admin dashboard).
function requirePlatformAdmin(req, res, next) {
  if (req.user?.platformRole !== 'PLATFORM_ADMIN') {
    return failure(res, 403, 'Platform admin access required');
  }
  next();
}

// Loads the caller's membership for :workspaceId (or req.body/query.workspaceId)
// and attaches it as req.membership = { role, workspaceId }. Platform admins
// bypass the membership check entirely (they can access any workspace).
async function requireWorkspaceMember(req, res, next) {
  const workspaceId = req.params.workspaceId || req.body.workspaceId || req.query.workspaceId;
  if (!workspaceId) return failure(res, 400, 'workspaceId is required');

  if (req.user.platformRole === 'PLATFORM_ADMIN') {
    req.membership = { role: 'OWNER', workspaceId, isPlatformAdmin: true };
    return next();
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: req.user.id } },
  });
  if (!membership) return failure(res, 403, 'You are not a member of this workspace');

  req.membership = { role: membership.role, workspaceId, isPlatformAdmin: false };
  next();
}

// Usage: requireWorkspaceRole('OWNER', 'ADMIN') - must run after requireWorkspaceMember
function requireWorkspaceRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.membership) return failure(res, 500, 'requireWorkspaceRole used without requireWorkspaceMember');
    if (req.membership.isPlatformAdmin) return next();
    if (!allowedRoles.includes(req.membership.role)) {
      return failure(res, 403, 'You do not have permission to perform this action in this workspace');
    }
    next();
  };
}

module.exports = { authenticate, requirePlatformAdmin, requireWorkspaceMember, requireWorkspaceRole };
