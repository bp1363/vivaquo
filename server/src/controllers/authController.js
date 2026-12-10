const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const env = require("../config/env");
const User = require("../models/User");
const Session = require("../models/Session");
const AppError = require("../utils/AppError");
const mailer = require("../services/mailer");

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);
const otpHash = (code) =>
  crypto.createHash("sha256").update(`${code}:${env.JWT_SECRET}`).digest("hex");
const createCode = () =>
  env.NODE_ENV === "test"
    ? "123456"
    : String(crypto.randomInt(100000, 1000000));
const safeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
});
const respond = (res, status, user) =>
  res.status(status).json({
    token: jwt.sign({ id: user.id }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    }),
    user: safeUser(user),
  });

const COOLDOWN_MS = env.NODE_ENV === "test" ? 0 : 30 * 1000;

async function issueOtp(user, purpose) {
  // The code was issued OTP_TTL before it expires; block rapid resends
  if (user.otpExpiresAt && user.otpPurpose === purpose && user.otpExpiresAt.getTime() - 10 * 60 * 1000 + COOLDOWN_MS > Date.now()) {
    throw new AppError(429, "Please wait 30 seconds before requesting another code.");
  }
  const code = createCode();
  user.otpHash = otpHash(code);
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.otpPurpose = purpose;
  user.otpAttempts = 0;
  await user.save();
  try {
    await mailer.sendOtp(
      user.email,
      code,
      purpose === "login" ? "sign in to Vivaquo" : "verify your email address",
    );
  } catch (err) {
    // Keep the technical details in the backend terminal only.
    console.error("OTP email delivery failed:", {
      code: err.code,
      command: err.command,
      responseCode: err.responseCode,
    });

    // Remove the OTP because email delivery failed.
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpPurpose = undefined;
    user.otpAttempts = 0;
    await user.save();

    // Never expose SMTP credentials or provider errors to users.
    throw new AppError(
      503,
      "We couldn't send your verification code. Please check your email settings or try again later.",
    );
  }
}

async function verifyCode(user, code, purpose) {
  if (
    !user ||
    !user.otpHash ||
    user.otpPurpose !== purpose ||
    !user.otpExpiresAt ||
    user.otpExpiresAt < new Date()
  ) {
    throw new AppError(400, "Code is invalid or expired. Request a new one.");
  }
  if (user.otpAttempts >= 5)
    throw new AppError(429, "Too many incorrect codes. Request a new code.");
  user.otpAttempts += 1;
  const matches = crypto.timingSafeEqual(
    Buffer.from(user.otpHash),
    Buffer.from(otpHash(code)),
  );
  if (!matches) {
    await user.save();
    throw new AppError(400, "Incorrect verification code");
  }
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.otpPurpose = undefined;
  user.otpAttempts = 0;
}

exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  let user = await User.findOne({ email }).select("+otpExpiresAt +otpPurpose");
  if (user?.emailVerified)
    throw new AppError(409, "Email already registered. Please sign in.");
  if (user) {
    user.name = name;
    user.password = await bcrypt.hash(password, 12);
  } else {
    user = new User({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      emailVerified: false,
    });
  }
  await issueOtp(user, "verify");
  res
    .status(202)
    .json({
      requiresOtp: true,
      email: user.email,
      message: "A verification code has been sent to your email.",
    });
};

exports.verifyEmail = async (req, res) => {
  const { email, code } = req.body;
  const user = await User.findOne({ email }).select(
    "+otpHash +otpExpiresAt +otpPurpose +otpAttempts",
  );
  await verifyCode(user, code, "verify");
  user.emailVerified = true;
  await user.save();
  respond(res, 200, user);
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password +otpExpiresAt +otpPurpose");
  const matches = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!user || !matches) throw new AppError(401, "Invalid email or password");
  if (!user.emailVerified) {
    // Correct password but the email was never verified: send a fresh code
    try {
      await issueOtp(user, "verify");
    } catch (err) {
      if (err.status !== 429) throw err;
    }
    throw new AppError(403, "Verify your email to continue. We sent you a code.", "EMAIL_NOT_VERIFIED");
  }
  respond(res, 200, user);
};

exports.resendVerification = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+otpExpiresAt +otpPurpose");
  if (user && !user.emailVerified) await issueOtp(user, "verify");
  res.json({ message: "If the email is waiting for verification, a new code has been sent." });
};

exports.requestLoginOtp = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+otpExpiresAt +otpPurpose");
  // Same answer whether or not the account exists, so emails cannot be probed
  if (user?.emailVerified) await issueOtp(user, "login");
  res.json({
    message:
      "If an active verified account exists, a sign-in code has been sent.",
  });
};

exports.loginWithOtp = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select(
    "+otpHash +otpExpiresAt +otpPurpose +otpAttempts",
  );
  await verifyCode(user, req.body.code, "login");
  await user.save();
  respond(res, 200, user);
};

exports.me = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError(401, "Account not found");
  res.json({ user: safeUser(user) });
};

exports.deleteAccount = async (req, res) => {
  const user = await User.findById(req.userId).select("+password");
  if (!user) throw new AppError(401, "Account not found");
  if (!(await bcrypt.compare(req.body.password, user.password)))
    throw new AppError(403, "Incorrect password");
  await Session.deleteMany({ user: user._id });
  await user.deleteOne();
  res.status(204).end();
};
