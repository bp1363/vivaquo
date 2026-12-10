require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const env = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");
const ai = require("./services/ai");

async function start() {
  await connectDB();
  const server = app.listen(env.PORT, () => {
    console.log(`Server running on ${env.PORT} (AI provider: ${ai.provider})`);
  });

  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});
