// Lightweight token estimate: ~4 characters per token for English text.
// Good enough for chunk-sizing purposes; we don't need exact tokenizer
// parity with OpenAI's BPE here, just consistent, reasonably-sized chunks.
function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

// Splits text into overlapping chunks targeting `sizeTokens` tokens each,
// breaking on paragraph/sentence boundaries where possible so chunks read
// naturally and citations map to coherent passages.
function chunkText(text, { sizeTokens = 500, overlapTokens = 75 } = {}) {
  const sizeChars = sizeTokens * 4;
  const overlapChars = overlapTokens * 4;

  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let current = '';

  function pushCurrent() {
    if (current.trim()) {
      chunks.push(current.trim());
    }
  }

  for (const para of paragraphs) {
    if ((current + '\n\n' + para).length > sizeChars && current) {
      pushCurrent();
      // start next chunk with overlap from the end of the previous one
      const overlapStart = Math.max(current.length - overlapChars, 0);
      current = current.slice(overlapStart) + '\n\n' + para;
    } else {
      current = current ? current + '\n\n' + para : para;
    }

    // Handle paragraphs longer than a whole chunk by hard-splitting them
    while (current.length > sizeChars * 1.5) {
      pushCurrent();
      const overlapStart = Math.max(current.length - overlapChars, 0);
      current = current.slice(overlapStart);
    }
  }
  pushCurrent();

  return chunks.map((content, i) => ({
    chunkIndex: i,
    content,
    tokenCount: estimateTokens(content),
  }));
}

module.exports = { chunkText, estimateTokens };
