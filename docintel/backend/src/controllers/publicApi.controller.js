const prisma = require('../config/db');
const { success } = require('../utils/apiResponse');
const { retrieveContext } = require('../services/chat.service');

// GET /api/v1/documents  (API-key authenticated, scoped to the key's workspace)
async function listDocuments(req, res) {
  const documents = await prisma.document.findMany({
    where: { workspaceId: req.apiKeyWorkspaceId, status: 'READY' },
    select: { id: true, originalName: true, summary: true, pageCount: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return success(res, 200, 'Documents fetched', documents);
}

// POST /api/v1/search  { query, documentIds? }  — programmatic RAG search,
// returns matching chunks without going through the chat/streaming flow.
async function searchDocuments(req, res) {
  const { query, documentIds } = req.body;
  const { citations } = await retrieveContext({ question: query, workspaceId: req.apiKeyWorkspaceId, documentIds });
  return success(res, 200, 'Search results', citations);
}

module.exports = { listDocuments, searchDocuments };
