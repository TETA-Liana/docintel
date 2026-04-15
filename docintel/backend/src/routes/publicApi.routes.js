const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const controller = require('../controllers/publicApi.controller');
const { authenticateApiKey } = require('../middleware/apiKeyAuth');

// Public/programmatic API surface: authenticated by X-API-Key rather than a
// JWT, and rate-limited per key (not per IP) so one workspace's usage can't
// starve another's.
const apiKeyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60, // 60 requests/minute per API key
  keyGenerator: (req) => req.headers['x-api-key'] || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Rate limit exceeded for this API key. Try again shortly.' },
});

router.use(authenticateApiKey, apiKeyLimiter);

router.get('/documents', controller.listDocuments);
router.post('/search', controller.searchDocuments);

module.exports = router;
