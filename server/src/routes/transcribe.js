const router = require("express").Router();
const multer = require("multer");
const auth = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimit");
const ai = require("../services/ai");
const gemini = require("../services/gemini");
const AppError = require("../utils/AppError");

// Audio stays in memory and is never saved
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 2 },
});

const TYPES = /^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac)/;

router.post("/", auth, aiLimiter, upload.single("audio"), async (req, res) => {
  if (ai.provider === "demo") throw new AppError(501, "Transcription needs the AI key to be configured");
  if (!req.file || req.file.size < 1000) throw new AppError(400, "No audio received");
  const mime = req.file.mimetype || "";
  if (!TYPES.test(mime)) throw new AppError(400, "Unsupported audio format");

  const role = String(req.body?.role || "").slice(0, 100);
  const text = await gemini.transcribe(req.file.buffer, mime.split(";")[0], role);
  res.json({ text: text.slice(0, 5000) });
});

module.exports = router;
