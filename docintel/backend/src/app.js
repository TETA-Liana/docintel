require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const workspaceRoutes = require('./routes/workspace.routes');
const invitationRoutes = require('./routes/invitation.routes');
const documentRoutes = require('./routes/document.routes');
const chatRoutes = require('./routes/chat.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const apiKeyRoutes = require('./routes/apiKey.routes');
const adminRoutes = require('./routes/admin.routes');
const publicApiRoutes = require('./routes/publicApi.routes');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));

// Global per-IP rate limit for the interactive (JWT-based) API.
const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 600 });
app.use('/api', globalLimiter);

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// Chat messages are also individually throttled per-IP on top of the
// per-workspace monthly quota (see middleware/quota.js), since each message
// triggers embedding + LLM calls and is the most expensive route in the app.
const chatLimiter = rateLimit({ windowMs: 60 * 1000, max: 20 });
app.use('/api/workspaces/:workspaceId/conversations/:conversationId/messages', chatLimiter);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'OK', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/workspaces/:workspaceId/documents', documentRoutes);
app.use('/api/workspaces/:workspaceId/conversations', chatRoutes);
app.use('/api/workspaces/:workspaceId/analytics', analyticsRoutes);
app.use('/api/workspaces/:workspaceId/api-keys', apiKeyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/v1', publicApiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
