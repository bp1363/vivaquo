const dns = require("dns");
const mongoose = require("mongoose");
const env = require("./env");

module.exports = async function connectDB() {
  // Some networks block the SRV lookup that "mongodb+srv://" needs
  if (env.DNS_SERVERS) {
    dns.setServers(env.DNS_SERVERS.split(",").map((s) => s.trim()));
  }
  await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("MongoDB connected");
};
