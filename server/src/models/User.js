const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: true },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    otpPurpose: { type: String, select: false },
    otpAttempts: { type: Number, default: 0, select: false },
    usageDay: { type: String },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
