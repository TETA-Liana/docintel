const prisma = require('../config/db');
const env = require('../config/env');
const { extractText } = require('./textExtraction.service');
const { chunkText } = require('../utils/textChunker');
const { generateEmbeddings, generateSummary } = require('./openai.service');
const { saveChunkEmbeddings } = require('./vector.service');
const { recordUsage } = require('./usage.service');

// Runs the full pipeline for a newly-uploaded document:
//  1. Extract text (PDF/DOCX)
//  2. Chunk it
//  3. Embed each chunk and store in pgvector
//  4. Generate a summary
//  5. Mark the document READY (or FAILED with an error message)
//
// This is invoked fire-and-forget right after upload (see document.controller.js).
// In a larger deployment this would run on a job queue (BullMQ/Redis) instead
// of inline in the request process; the function boundary here is written so
// that swapping it behind a queue later is a small change (see workers/README).
async function processDocument(documentId) {
  const document = await prisma.document.findUnique({ where: { id: documentId } });
  if (!document) return;

  try {
    await prisma.document.update({ where: { id: documentId }, data: { status: 'PROCESSING' } });

    const { text, pageCount } = await extractText(document.storagePath, document.mimeType);
    if (!text || !text.trim()) {
      throw new Error('No extractable text was found in this document.');
    }

    const chunks = chunkText(text, {
      sizeTokens: env.chunking.sizeTokens,
      overlapTokens: env.chunking.overlapTokens,
    });

    // Persist chunks first (without embeddings) so we have stable IDs to
    // attach vectors to.
    const createdChunks = await prisma.$transaction(
      chunks.map((c) =>
        prisma.documentChunk.create({
          data: {
            documentId,
            chunkIndex: c.chunkIndex,
            content: c.content,
            tokenCount: c.tokenCount,
          },
        })
      )
    );

    const { embeddings, totalTokens: embeddingTokens } = await generateEmbeddings(chunks.map((c) => c.content));
    await saveChunkEmbeddings(createdChunks.map((chunk, i) => ({ id: chunk.id, embedding: embeddings[i] })));

    await recordUsage({
      workspaceId: document.workspaceId,
      userId: document.uploadedById,
      type: 'EMBEDDING_GENERATED',
      tokensUsed: embeddingTokens,
      metadata: { documentId, chunkCount: chunks.length },
    });

    const { summary, promptTokens, completionTokens } = await generateSummary(text);

    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: 'READY',
        pageCount: pageCount ?? undefined,
        summary,
        summaryModel: env.openai.summaryModel,
      },
    });

    await recordUsage({
      workspaceId: document.workspaceId,
      userId: document.uploadedById,
      type: 'SUMMARY_GENERATED',
      tokensUsed: promptTokens + completionTokens,
      metadata: { documentId },
    });

    await recordUsage({
      workspaceId: document.workspaceId,
      userId: document.uploadedById,
      type: 'DOCUMENT_PROCESSED',
      metadata: { documentId, chunkCount: chunks.length, pageCount },
    });
  } catch (err) {
    console.error(`Document processing failed for ${documentId}:`, err.message);
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'FAILED', processingError: err.message },
    });
  }
}

module.exports = { processDocument };
