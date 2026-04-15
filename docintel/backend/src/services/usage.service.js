const prisma = require('../config/db');

// Records a usage event. Used both for analytics (admin dashboard, per-workspace
// usage charts) and for quota enforcement (see rateLimit.middleware.js).
async function recordUsage({ workspaceId, userId, type, tokensUsed = 0, costEstimateUsd = 0, metadata }) {
  return prisma.usageEvent.create({
    data: { workspaceId, userId, type, tokensUsed, costEstimateUsd, metadata },
  });
}

function currentMonthStart() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

async function countThisMonth(workspaceId, type) {
  return prisma.usageEvent.count({
    where: { workspaceId, type, createdAt: { gte: currentMonthStart() } },
  });
}

// Aggregated usage for the workspace analytics page: totals by type, daily
// trend, and top token consumers.
async function getWorkspaceUsageSummary(workspaceId, { from, to } = {}) {
  const where = { workspaceId };
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const [byType, events, totalTokens] = await Promise.all([
    prisma.usageEvent.groupBy({ by: ['type'], where, _count: true, _sum: { tokensUsed: true, costEstimateUsd: true } }),
    prisma.usageEvent.findMany({ where, select: { createdAt: true, type: true, tokensUsed: true } }),
    prisma.usageEvent.aggregate({ where, _sum: { tokensUsed: true, costEstimateUsd: true } }),
  ]);

  const dailyTrend = {};
  for (const e of events) {
    const day = e.createdAt.toISOString().slice(0, 10);
    dailyTrend[day] = dailyTrend[day] || { date: day, DOCUMENT_UPLOAD: 0, CHAT_MESSAGE: 0, tokensUsed: 0 };
    dailyTrend[day][e.type] = (dailyTrend[day][e.type] || 0) + 1;
    dailyTrend[day].tokensUsed += e.tokensUsed;
  }

  return {
    byType: byType.map((t) => ({
      type: t.type,
      count: t._count,
      tokensUsed: t._sum.tokensUsed || 0,
      costEstimateUsd: Number(t._sum.costEstimateUsd || 0),
    })),
    dailyTrend: Object.values(dailyTrend).sort((a, b) => (a.date < b.date ? -1 : 1)),
    totalTokens: totalTokens._sum.tokensUsed || 0,
    totalCostUsd: Number(totalTokens._sum.costEstimateUsd || 0),
  };
}

// Platform-wide analytics for PLATFORM_ADMIN users.
async function getPlatformUsageSummary() {
  const [totalWorkspaces, totalUsers, totalDocuments, totalMessages, byType] = await Promise.all([
    prisma.workspace.count(),
    prisma.user.count(),
    prisma.document.count(),
    prisma.message.count({ where: { role: 'USER' } }),
    prisma.usageEvent.groupBy({ by: ['type'], _count: true, _sum: { tokensUsed: true, costEstimateUsd: true } }),
  ]);

  const topWorkspaces = await prisma.usageEvent.groupBy({
    by: ['workspaceId'],
    _sum: { tokensUsed: true },
    orderBy: { _sum: { tokensUsed: 'desc' } },
    take: 10,
  });
  const workspaces = await prisma.workspace.findMany({ where: { id: { in: topWorkspaces.map((w) => w.workspaceId) } } });

  return {
    totalWorkspaces,
    totalUsers,
    totalDocuments,
    totalMessages,
    byType: byType.map((t) => ({
      type: t.type,
      count: t._count,
      tokensUsed: t._sum.tokensUsed || 0,
      costEstimateUsd: Number(t._sum.costEstimateUsd || 0),
    })),
    topWorkspaces: topWorkspaces.map((w) => ({
      workspace: workspaces.find((ws) => ws.id === w.workspaceId)?.name || 'Unknown',
      tokensUsed: w._sum.tokensUsed || 0,
    })),
  };
}

module.exports = { recordUsage, countThisMonth, getWorkspaceUsageSummary, getPlatformUsageSummary };
