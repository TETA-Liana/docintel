const fs = require('fs/promises');
const prisma = require('../config/db');
const { success, ApiError } = require('../utils/apiResponse');
const { recordAudit } = require('../services/auditLog.service');
const { recordUsage } = require('../services/usage.service');
const { processDocument } = require('../services/documentProcessing.service');

// POST /api/workspaces/:workspaceId/documents  (multipart upload, field name "file")
async function uploadDocument(req, res) {
  const { workspaceId } = req.params;
  if (!req.file) throw new ApiError(400, 'No file was uploaded');

  const document = await prisma.document.create({
    data: {
      workspaceId,
      uploadedById: req.user.id,
      originalName: req.file.originalname,
      storagePath: req.file.path,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      status: 'PENDING',
    },
  });

  await recordUsage({ workspaceId, userId: req.user.id, type: 'DOCUMENT_UPLOAD', metadata: { documentId: document.id } });
  await recordAudit({ workspaceId, userId: req.user.id, action: 'DOCUMENT_UPLOADED', entityType: 'Document', entityId: document.id });

  // Fire-and-forget: processing happens asynchronously so the upload request
  // returns immediately. The frontend polls document status (PENDING ->
  // PROCESSING -> READY/FAILED) to reflect progress.
  processDocument(document.id).catch((err) => console.error('processDocument failed:', err));

  return success(res, 201, 'Document uploaded and queued for processing', document);
}

// GET /api/workspaces/:workspaceId/documents
async function listDocuments(req, res) {
  const { workspaceId } = req.params;
  const { search, status, page = '1', pageSize = '20' } = req.query;

  const where = { workspaceId };
  if (status) where.status = status;
  if (search) where.originalName = { contains: search, mode: 'insensitive' };

  const take = Math.min(parseInt(pageSize, 10) || 20, 100);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * take;

  const [documents, total] = await Promise.all([
    prisma.document.findMany({
      where,
      include: { uploadedBy: { select: { name: true, email: true } }, _count: { select: { chunks: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.document.count({ where }),
  ]);

  return success(res, 200, 'Documents fetched', documents, {
    total, page: Number(page), pageSize: take, totalPages: Math.ceil(total / take),
  });
}

// GET /api/workspaces/:workspaceId/documents/:documentId
async function getDocument(req, res) {
  const document = await prisma.document.findUnique({
    where: { id: req.params.documentId },
    include: { uploadedBy: { select: { name: true, email: true } } },
  });
  if (!document || document.workspaceId !== req.params.workspaceId) throw new ApiError(404, 'Document not found');
  return success(res, 200, 'Document fetched', document);
}

// GET /api/workspaces/:workspaceId/documents/:documentId/chunks  (debugging/transparency view)
async function getDocumentChunks(req, res) {
  const chunks = await prisma.documentChunk.findMany({
    where: { documentId: req.params.documentId },
    select: { id: true, chunkIndex: true, content: true, tokenCount: true, pageNumber: true },
    orderBy: { chunkIndex: 'asc' },
  });
  return success(res, 200, 'Chunks fetched', chunks);
}

// POST /api/workspaces/:workspaceId/documents/:documentId/reprocess
async function reprocessDocument(req, res) {
  const document = await prisma.document.findUnique({ where: { id: req.params.documentId } });
  if (!document || document.workspaceId !== req.params.workspaceId) throw new ApiError(404, 'Document not found');

  await prisma.documentChunk.deleteMany({ where: { documentId: document.id } });
  await prisma.document.update({ where: { id: document.id }, data: { status: 'PENDING', processingError: null, summary: null } });

  processDocument(document.id).catch((err) => console.error('processDocument failed:', err));
  await recordAudit({ workspaceId: document.workspaceId, userId: req.user.id, action: 'DOCUMENT_REPROCESSED', entityType: 'Document', entityId: document.id });

  return success(res, 200, 'Document queued for reprocessing');
}

// DELETE /api/workspaces/:workspaceId/documents/:documentId
async function deleteDocument(req, res) {
  const document = await prisma.document.findUnique({ where: { id: req.params.documentId } });
  if (!document || document.workspaceId !== req.params.workspaceId) throw new ApiError(404, 'Document not found');

  await prisma.document.delete({ where: { id: document.id } });
  await fs.unlink(document.storagePath).catch(() => {}); // best-effort disk cleanup

  await recordAudit({ workspaceId: document.workspaceId, userId: req.user.id, action: 'DOCUMENT_DELETED', entityType: 'Document', entityId: document.id });
  return success(res, 200, 'Document deleted');
}

module.exports = { uploadDocument, listDocuments, getDocument, getDocumentChunks, reprocessDocument, deleteDocument };
