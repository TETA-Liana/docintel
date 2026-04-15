const prisma = require('../config/db');
const { failure } = require('../utils/apiResponse');
const { countThisMonth } = require('../services/usage.service');

// Enforces the workspace's monthly document/chat quotas (set on the Workspace
// row, editable by platform admins). This sits alongside express-rate-limit
// (which throttles request bursts) — this middleware throttles the workspace's
// *plan-level* usage over the whole month, persisted in the database so it
// survives server restarts and works across multiple API instances.
function enforceMonthlyQuota(usageType, quotaField) {
  return async (req, res, next) => {
    const workspaceId = req.membership?.workspaceId || req.params.workspaceId || req.body.workspaceId;
    if (!workspaceId) return failure(res, 400, 'workspaceId is required');

    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) return failure(res, 404, 'Workspace not found');

    const used = await countThisMonth(workspaceId, usageType);
    const quota = workspace[quotaField];

    if (used >= quota) {
      return failure(
        res,
        429,
        `This workspace has reached its monthly limit (${quota}) for this action. Upgrade the plan or wait until next month.`
      );
    }
    next();
  };
}

module.exports = { enforceMonthlyQuota };
