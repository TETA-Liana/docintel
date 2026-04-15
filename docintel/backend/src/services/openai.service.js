const OpenAI = require('openai');
const env = require('../config/env');

let client = null;
function getClient() {
  if (!env.openai.apiKey) {
    throw new Error('OPENAI_API_KEY is not configured. Set it in backend/.env to enable AI features.');
  }
  if (!client) client = new OpenAI({ apiKey: env.openai.apiKey });
  return client;
}

// Generates embeddings for a batch of text strings. OpenAI's embeddings
// endpoint accepts arrays directly, so chunks are batched (100 at a time)
// to stay well under request size limits.
async function generateEmbeddings(texts) {
  const openai = getClient();
  const batches = [];
  for (let i = 0; i < texts.length; i += 100) batches.push(texts.slice(i, i + 100));

  const results = [];
  let totalTokens = 0;
  for (const batch of batches) {
    const res = await openai.embeddings.create({ model: env.openai.embeddingModel, input: batch });
    results.push(...res.data.map((d) => d.embedding));
    totalTokens += res.usage?.total_tokens || 0;
  }
  return { embeddings: results, totalTokens };
}

async function generateSummary(text) {
  const openai = getClient();
  // Guard against extremely long documents overrunning the context window:
  // truncate to a generous but bounded slice. For very large documents a
  // production system would do map-reduce summarization instead.
  const truncated = text.length > 100_000 ? text.slice(0, 100_000) : text;

  const completion = await openai.chat.completions.create({
    model: env.openai.summaryModel,
    messages: [
      {
        role: 'system',
        content:
          'You summarize business documents clearly and concisely for busy professionals. ' +
          'Produce: a 2-3 sentence overview, then 3-6 bullet points of key facts, decisions, or figures. ' +
          'Use plain language. Do not invent information not present in the document.',
      },
      { role: 'user', content: `Summarize this document:\n\n${truncated}` },
    ],
    temperature: 0.3,
  });

  return {
    summary: completion.choices[0].message.content,
    promptTokens: completion.usage?.prompt_tokens || 0,
    completionTokens: completion.usage?.completion_tokens || 0,
  };
}

// Streams a RAG chat completion. `onToken` is called for each text delta;
// resolves with the full text and token usage once the stream ends.
async function streamChatCompletion({ systemPrompt, history, question }, onToken) {
  const openai = getClient();
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({ role: m.role.toLowerCase(), content: m.content })),
    { role: 'user', content: question },
  ];

  const stream = await openai.chat.completions.create({
    model: env.openai.chatModel,
    messages,
    temperature: 0.2,
    stream: true,
  });

  let fullText = '';
  for await (const part of stream) {
    const delta = part.choices[0]?.delta?.content || '';
    if (delta) {
      fullText += delta;
      onToken(delta);
    }
  }

  // Streaming responses don't return usage in every SDK version; estimate
  // completion tokens from the response length as a reasonable fallback.
  const estimatedCompletionTokens = Math.ceil(fullText.length / 4);
  const estimatedPromptTokens = Math.ceil(messages.reduce((sum, m) => sum + m.content.length, 0) / 4);

  return { fullText, promptTokens: estimatedPromptTokens, completionTokens: estimatedCompletionTokens };
}

module.exports = { generateEmbeddings, generateSummary, streamChatCompletion };
