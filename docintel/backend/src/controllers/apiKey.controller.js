const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/db');
const { success, ApiError } = require('../utils/apiResponse');
const { recordAudit } = require('../services/auditLog.service');

function generateKey() {
  const raw = `sk_live_${uuidv4().replace(/-/g, '')}`;
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash, prefix: raw.slice(0, 12) };
}

// POST /api/workspaces/:workspaceId/api-keys  (OWNER/ADMIN)
async function createApiKey(req, res) {
  const { workspaceId } = req.params;
  const { name } = req.body;
  const { raw, hash, prefix } = generateKey();

  const apiKey = await prisma.apiKey.create({
    data: { workspaceId, createdById: req.user.id, name: name || 'API key', keyPrefix: prefix, keyHash: hash },
  });

  await recordAudit({ workspaceId, userId: req.user.id, action: 'API_KEY_CREATED', entityType: 'ApiKey', entityId: apiKey.id });

  // The raw key is only ever shown once, right here at creation time.
  return success(res, 201, 'API key created. Copy it now — it will not be shown again.', { ...apiKey, rawKey: raw });
}

// GET /api/workspaces/:workspaceId/api-keys
async function listApiKeys(req, res) {
  const keys = await prisma.apiKey.findMany({
    where: { workspaceId: req.params.workspaceId },
    select: { id: true, name: true, keyPrefix: true, lastUsedAt: true, revokedAt: true, createdAt: true, createdBy: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return success(res, 200, 'API keys fetched', keys);
}

// DELETE /api/workspaces/:workspaceId/api-keys/:keyId  (revoke)
async function revokeApiKey(req, res) {
  const key = await prisma.apiKey.findUnique({ where: { id: req.params.keyId } });
  if (!key || key.workspaceId !== req.params.workspaceId) throw new ApiError(404, 'API key not found');

  await prisma.apiKey.update({ where: { id: key.id }, data: { revokedAt: new Date() } });
  await recordAudit({ workspaceId: key.workspaceId, userId: req.user.id, action: 'API_KEY_REVOKED', entityType: 'ApiKey', entityId: key.id });
  return success(res, 200, 'API key revoked');
}

module.exports = { createApiKey, listApiKeys, revokeApiKey };
