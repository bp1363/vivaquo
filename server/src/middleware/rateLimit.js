const { rateLimit } = require("express-rate-limit");
const env = require("../config/env");

const limiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test",
    ...options,
  });

exports.authLimiter = limiter({
  limit: 20,
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Please try again in 15 minutes." },
});

// Limits OTP email sending separately.
exports.otpSendLimiter = limiter({
  limit: 5,
  message: {
    message: "Too many verification emails requested. Please wait 15 minutes.",
  },
});

// Limits OTP verification requests separately.
exports.otpVerifyLimiter = limiter({
  limit: 10,
  message: {
    message: "Too many verification attempts. Please wait 15 minutes.",
  },
});

exports.aiLimiter = limiter({
  limit: 40,
  keyGenerator: (req) => req.userId,
  message: { message: "AI request limit reached, try again in a few minutes" },
});
