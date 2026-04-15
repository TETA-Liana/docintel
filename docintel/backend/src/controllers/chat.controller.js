const prisma = require('../config/db');
const { success, ApiError } = require('../utils/apiResponse');
const { retrieveContext, buildSystemPrompt } = require('../services/chat.service');
const { streamChatCompletion } = require('../services/openai.service');
const { recordUsage } = require('../services/usage.service');
const { recordAudit } = require('../services/auditLog.service');

// POST /api/workspaces/:workspaceId/conversations
async function createConversation(req, res) {
  const { workspaceId } = req.params;
  const { title, documentIds } = req.body;

  const conversation = await prisma.conversation.create({
    data: {
      workspaceId,
      userId: req.user.id,
      title: title || 'New conversation',
      documents: documentIds?.length ? { create: documentIds.map((documentId) => ({ documentId })) } : undefined,
    },
    include: { documents: { include: { document: { select: { id: true, originalName: true } } } } },
  });

  return success(res, 201, 'Conversation created', conversation);
}

// GET /api/workspaces/:workspaceId/conversations
async function listConversations(req, res) {
  const { workspaceId } = req.params;
  // Members see their own conversations; owners/admins can see everyone's via ?all=true
  const where = { workspaceId };
  if (!(req.query.all === 'true' && ['OWNER', 'ADMIN'].includes(req.membership.role))) {
    where.userId = req.user.id;
  }

  const conversations = await prisma.conversation.findMany({
    where,
    include: {
      documents: { include: { document: { select: { id: true, originalName: true } } } },
      user: { select: { name: true, email: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 50,
  });

  return success(res, 200, 'Conversations fetched', conversations);
}

// GET /api/workspaces/:workspaceId/conversations/:conversationId
async function getConversation(req, res) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: req.params.conversationId },
    include: {
      documents: { include: { document: { select: { id: true, originalName: true, status: true } } } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!conversation || conversation.workspaceId !== req.params.workspaceId) {
    throw new ApiError(404, 'Conversation not found');
  }
  if (conversation.userId !== req.user.id && !['OWNER', 'ADMIN'].includes(req.membership.role)) {
    throw new ApiError(403, 'You can only view your own conversations');
  }
  return success(res, 200, 'Conversation fetched', conversation);
}

// DELETE /api/workspaces/:workspaceId/conversations/:conversationId
async function deleteConversation(req, res) {
  const conversation = await prisma.conversation.findUnique({ where: { id: req.params.conversationId } });
  if (!conversation || conversation.workspaceId !== req.params.workspaceId) throw new ApiError(404, 'Conversation not found');
  if (conversation.userId !== req.user.id && !['OWNER', 'ADMIN'].includes(req.membership.role)) {
    throw new ApiError(403, 'You can only delete your own conversations');
  }
  await prisma.conversation.delete({ where: { id: conversation.id } });
  return success(res, 200, 'Conversation deleted');
}

// POST /api/workspaces/:workspaceId/conversations/:conversationId/messages
// Streams the assistant's reply via Server-Sent Events. Event types sent:
//   "token"    { text }              - incremental text as it's generated
//   "citations" { citations }        - sent once, right before streaming starts
//   "done"     { messageId }         - stream complete
//   "error"    { message }           - something went wrong mid-stream
async function sendMessage(req, res) {
  const { workspaceId, conversationId } = req.params;
  const { content } = req.body;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { documents: true, messages: { orderBy: { createdAt: 'asc' }, take: 20 } },
  });
  if (!conversation || conversation.workspaceId !== workspaceId) throw new ApiError(404, 'Conversation not found');
  if (conversation.userId !== req.user.id) throw new ApiError(403, 'You can only send messages in your own conversations');

  const userMessage = await prisma.message.create({
    data: { conversationId, userId: req.user.id, role: 'USER', content },
  });
  await recordUsage({ workspaceId, userId: req.user.id, type: 'CHAT_MESSAGE', metadata: { conversationId, role: 'USER' } });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  function sendEvent(event, data) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  try {
    const documentIds = conversation.documents.map((d) => d.documentId);
    const { contextBlock, citations, embeddingTokens } = await retrieveContext({
      question: content,
      workspaceId,
      documentIds,
    });

    sendEvent('citations', { citations, userMessageId: userMessage.id });

    const systemPrompt = buildSystemPrompt(contextBlock, citations.length > 0);
    const history = conversation.messages.map((m) => ({ role: m.role, content: m.content }));

    const { fullText, promptTokens, completionTokens } = await streamChatCompletion(
      { systemPrompt, history, question: content },
      (delta) => sendEvent('token', { text: delta })
    );

    const assistantMessage = await prisma.message.create({
      data: {
        conversationId,
        role: 'ASSISTANT',
        content: fullText,
        citations,
        promptTokens,
        completionTokens,
        model: require('../config/env').openai.chatModel,
      },
    });

    await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });

    // Auto-title new conversations from the first exchange
    if (conversation.title === 'New conversation' && conversation.messages.length === 0) {
      const shortTitle = content.slice(0, 60);
      await prisma.conversation.update({ where: { id: conversationId }, data: { title: shortTitle } });
    }

    await recordUsage({
      workspaceId,
      userId: req.user.id,
      type: 'CHAT_MESSAGE',
      tokensUsed: promptTokens + completionTokens + embeddingTokens,
      metadata: { conversationId, role: 'ASSISTANT' },
    });

    sendEvent('done', { messageId: assistantMessage.id });
    res.end();
  } catch (err) {
    console.error('Chat stream error:', err);
    sendEvent('error', { message: err.message || 'Something went wrong generating a response' });
    res.end();
  }
}

module.exports = { createConversation, listConversations, getConversation, deleteConversation, sendMessage };
