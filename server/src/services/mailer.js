const nodemailer = require("nodemailer");
const env = require("../config/env");

let transporter;
function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.MAIL_FROM) {
    throw new Error("Email delivery is not configured. Add SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM.");
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
}

exports.sendOtp = async (email, code, purpose = "verify your email") => {
  if (env.NODE_ENV === "test") return;
  // Development without SMTP: print the code in this terminal instead of failing
  if (env.NODE_ENV !== "production" && !env.SMTP_HOST) {
    console.log(`\n[dev email] code to ${purpose} for ${email}: ${code}\n`);
    return;
  }
  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: `Your Vivaquo verification code`,
    text: `Your code to ${purpose} is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#24243b"><h1 style="color:#7259df">Vivaquo</h1><p>Use this code to ${purpose}:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f4f1ff;border-radius:12px;text-align:center">${code}</div><p>This code expires in 10 minutes. Never share it with anyone.</p><small>If you did not request this code, ignore this email.</small></div>`,
  });
};
