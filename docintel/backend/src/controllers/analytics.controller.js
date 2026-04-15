const prisma = require('../config/db');
const { success } = require('../utils/apiResponse');
const { getWorkspaceUsageSummary, getPlatformUsageSummary } = require('../services/usage.service');

// GET /api/workspaces/:workspaceId/analytics
async function getWorkspaceAnalytics(req, res) {
  const { workspaceId } = req.params;
  const { from, to } = req.query;

  const [usage, documentCount, memberCount, conversationCount] = await Promise.all([
    getWorkspaceUsageSummary(workspaceId, { from, to }),
    prisma.document.count({ where: { workspaceId } }),
    prisma.workspaceMember.count({ where: { workspaceId } }),
    prisma.conversation.count({ where: { workspaceId } }),
  ]);

  return success(res, 200, 'Workspace analytics fetched', { ...usage, documentCount, memberCount, conversationCount });
}

// GET /api/admin/analytics  (platform admin only, cross-workspace)
async function getPlatformAnalytics(req, res) {
  const summary = await getPlatformUsageSummary();
  return success(res, 200, 'Platform analytics fetched', summary);
}

module.exports = { getWorkspaceAnalytics, getPlatformAnalytics };
