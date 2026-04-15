const prisma = require('../config/db');

// Prisma's client doesn't speak pgvector natively, so every read/write of the
// `embedding` column goes through raw SQL here. The column type is
// `vector(1536)` (see prisma/schema.prisma) matching OpenAI's
// text-embedding-3-small output size.

function toVectorLiteral(embedding) {
  // pgvector's text input format: '[0.123,0.456,...]'
  return `[${embedding.join(',')}]`;
}

// Writes embeddings for a batch of already-created DocumentChunk rows.
// `items` = [{ id, embedding: number[] }]
async function saveChunkEmbeddings(items) {
  for (const item of items) {
    await prisma.$executeRawUnsafe(
      `UPDATE document_chunks SET embedding = $1::vector WHERE id = $2`,
      toVectorLiteral(item.embedding),
      item.id
    );
  }
}

// Cosine-similarity search across chunks. Optionally scoped to a specific
// list of document IDs (used when a conversation is pinned to certain
// documents) or to a whole workspace (used for workspace-wide search).
// Returns chunks with a `similarity` score in [0, 1] (1 = identical).
async function searchSimilarChunks({ embedding, workspaceId, documentIds, topK = 6 }) {
  const vectorLiteral = toVectorLiteral(embedding);

  const documentFilter = documentIds && documentIds.length > 0
    ? `AND dc."documentId" = ANY($3::uuid[])`
    : '';

  const params = [vectorLiteral, workspaceId];
  if (documentIds && documentIds.length > 0) params.push(documentIds);
  params.push(topK);
  const topKParamIndex = params.length;

  const rows = await prisma.$queryRawUnsafe(
    `
    SELECT
      dc.id,
      dc."documentId",
      dc."chunkIndex",
      dc.content,
      dc."pageNumber",
      d."originalName" AS "documentName",
      1 - (dc.embedding <=> $1::vector) AS similarity
    FROM document_chunks dc
    JOIN documents d ON d.id = dc."documentId"
    WHERE d."workspaceId" = $2
      AND dc.embedding IS NOT NULL
      ${documentFilter}
    ORDER BY dc.embedding <=> $1::vector ASC
    LIMIT $${topKParamIndex}
    `,
    ...params
  );

  return rows;
}

module.exports = { saveChunkEmbeddings, searchSimilarChunks, toVectorLiteral };
