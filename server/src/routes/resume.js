const router = require("express").Router();
const multer = require("multer");
const auth = require("../middleware/auth");
const { aiLimiter } = require("../middleware/rateLimit");
const { extractPdf } = require("../services/resume");
const AppError = require("../utils/AppError");

// Kept in memory only: the file itself is never saved
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 },
});

router.post("/extract", auth, aiLimiter, upload.single("resume"), async (req, res) => {
  if (!req.file) throw new AppError(400, "Choose a PDF file");
  res.json({ text: await extractPdf(req.file.buffer) });
});

module.exports = router;
