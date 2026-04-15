const prisma = require('../config/db');

async function recordAudit({ workspaceId, userId, action, entityType, entityId, details, ipAddress }) {
  try {
    await prisma.auditLog.create({
      data: {
        workspaceId: workspaceId || null,
        userId: userId || null,
        action,
        entityType,
        entityId: entityId || null,
        details: details || undefined,
        ipAddress: ipAddress || null,
      },
    });
  } catch (err) {
    console.error('Failed to record audit log:', err.message);
  }
}

module.exports = { recordAudit };
