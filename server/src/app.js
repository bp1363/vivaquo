const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");
const env = require("./config/env");
const ai = require("./services/ai");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL.split(",").map((s) => s.trim().replace(/\/$/, "")) }));
app.use(express.json({ limit: "50kb" }));
if (env.NODE_ENV !== "test") app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health", (req, res) => {
  const up = mongoose.connection.readyState === 1;
  res.status(up ? 200 : 503).json({ status: up ? "ok" : "degraded", ai: ai.provider });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/sessions", require("./routes/sessions"));
app.use("/api/transcribe", require("./routes/transcribe"));
app.use("/api/resume", require("./routes/resume"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
