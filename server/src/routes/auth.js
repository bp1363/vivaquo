const router = require("express").Router();

const controller = require("../controllers/authController");
const auth = require("../middleware/auth");
const validate = require("../middleware/validate");

const {
  authLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
} = require("../middleware/rateLimit");

const schemas = require("../validators");

// Register a new user and send verification OTP
router.post(
  "/register",
  otpSendLimiter,
  validate(schemas.register),
  controller.register,
);

// Verify registration OTP
router.post(
  "/verify-email",
  otpVerifyLimiter,
  validate(schemas.verifyOtp),
  controller.verifyEmail,
);

// Send a new verification code
router.post(
  "/resend-verification",
  otpSendLimiter,
  validate(schemas.requestOtp),
  controller.resendVerification,
);

// Login using email and password
router.post("/login", authLimiter, validate(schemas.login), controller.login);

// Request OTP for passwordless login
router.post(
  "/login-otp/request",
  otpSendLimiter,
  validate(schemas.requestOtp),
  controller.requestLoginOtp,
);

// Verify OTP and complete passwordless login
router.post(
  "/login-otp/verify",
  otpVerifyLimiter,
  validate(schemas.loginOtp),
  controller.loginWithOtp,
);

// Get current authenticated user
router.get("/me", auth, controller.me);

// Delete current user account
router.delete(
  "/me",
  auth,
  authLimiter,
  validate(schemas.deleteAccount),
  controller.deleteAccount,
);

module.exports = router;
