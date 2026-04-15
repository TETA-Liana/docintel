const { generateEmbeddings } = require('./openai.service');
const { searchSimilarChunks } = require('./vector.service');
const env = require('../config/env');

// Retrieves the most relevant chunks for a question (RAG retrieval step) and
// shapes them into both a prompt-ready context block and a citations array
// the frontend can render as clickable source references.
async function retrieveContext({ question, workspaceId, documentIds }) {
  const { embeddings, totalTokens } = await generateEmbeddings([question]);
  const chunks = await searchSimilarChunks({
    embedding: embeddings[0],
    workspaceId,
    documentIds,
    topK: env.rag.topK,
  });

  const citations = chunks.map((c, i) => ({
    ref: i + 1,
    chunkId: c.id,
    documentId: c.documentId,
    documentName: c.documentName,
    chunkIndex: c.chunkIndex,
    pageNumber: c.pageNumber,
    snippet: c.content.slice(0, 320),
    similarity: Number(c.similarity),
  }));

  const contextBlock = citations
    .map((c) => `[${c.ref}] (Source: ${c.documentName}${c.pageNumber ? `, page ${c.pageNumber}` : ''})\n${c.snippet}`)
    .join('\n\n');

  return { contextBlock, citations, embeddingTokens: totalTokens };
}

function buildSystemPrompt(contextBlock, hasContext) {
  if (!hasContext) {
    return (
      'You are a helpful assistant for a document intelligence platform. ' +
      'No relevant document context was found for this question. Politely tell the user you ' +
      "couldn't find anything relevant in their documents, and ask them to rephrase or upload a relevant document."
    );
  }
  return (
    'You are a helpful assistant answering questions strictly using the provided document excerpts. ' +
    'Cite sources inline using the bracketed numbers exactly as given, e.g. "Revenue grew 12% [1]." ' +
    'If the excerpts do not contain the answer, say so clearly rather than guessing. ' +
    'Be concise and direct.\n\n' +
    `Document excerpts:\n${contextBlock}`
  );
}

module.exports = { retrieveContext, buildSystemPrompt };
