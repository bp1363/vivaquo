const AppError = require("../utils/AppError");

const MAX_CHARS = 8000;

// Contact details are not needed for questions, so they are not stored or sent to the AI
const redact = (text) =>
  text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\+?\d[\d ()-]{8,}\d/g, (m) => (m.replace(/\D/g, "").length >= 10 ? "[phone]" : m));

async function extractPdf(buffer) {
  if (buffer.subarray(0, 5).toString() !== "%PDF-") {
    throw new AppError(400, "Upload a PDF file");
  }
  let text;
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    ({ text } = await extractText(pdf, { mergePages: true }));
  } catch {
    throw new AppError(400, "Could not read this PDF. Paste the resume text instead");
  }
  const clean = redact(text.replace(/\s+/g, " ").trim());
  if (clean.length < 50) {
    throw new AppError(400, "No text found in this PDF. Paste the resume text instead");
  }
  return clean.slice(0, MAX_CHARS);
}

module.exports = { extractPdf, redact };
