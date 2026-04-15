const fs = require('fs/promises');
const mammoth = require('mammoth');

// Extracts plain text (and a rough page count where available) from an
// uploaded file on disk based on its mime type.
async function extractText(filePath, mimeType) {
  if (mimeType === 'application/pdf') {
    // Required lazily: pdf-parse's index.js runs a debug code path on import
    // in some versions when required at the top of a file with no arguments;
    // requiring it here keeps that contained to actual PDF processing.
    const pdfParse = require('pdf-parse');
    const buffer = await fs.readFile(filePath);
    const data = await pdfParse(buffer);
    return { text: data.text, pageCount: data.numpages };
  }

  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const buffer = await fs.readFile(filePath);
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value, pageCount: null };
  }

  throw new Error(`Unsupported mime type for text extraction: ${mimeType}`);
}

module.exports = { extractText };
