const crypto = require('crypto');
const prisma = require('../config/db');
const { failure } = require('../utils/apiResponse');

// Alternative auth path for programmatic/API-key access (as opposed to the
// browser JWT flow). Expects header: "X-API-Key: sk_live_...".
// On success, attaches req.apiKeyWorkspaceId so downstream handlers can
// scope data access without needing a JWT-authenticated user.
async function authenticateApiKey(req, res, next) {
  const key = req.headers['x-api-key'];
  if (!key) return failure(res, 401, 'X-API-Key header required');

  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  const apiKey = await prisma.apiKey.findUnique({ where: { keyHash } });
  if (!apiKey || apiKey.revokedAt) return failure(res, 401, 'Invalid or revoked API key');

  await prisma.apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } });

  req.apiKeyWorkspaceId = apiKey.workspaceId;
  req.membership = { workspaceId: apiKey.workspaceId, role: 'MEMBER', isPlatformAdmin: false, viaApiKey: true };
  next();
}

module.exports = { authenticateApiKey };
