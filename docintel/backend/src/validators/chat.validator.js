const { z } = require('zod');

// workspaceId comes from the URL (this router is mounted under
// /api/workspaces/:workspaceId/conversations), not from the body.
const createConversationSchema = z.object({
  title: z.string().optional(),
  documentIds: z.array(z.string().uuid()).optional().default([]),
});

const sendMessageSchema = z.object({
  content: z.string().min(1),
});

module.exports = { createConversationSchema, sendMessageSchema };
