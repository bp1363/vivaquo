const { z } = require("zod");

const text = (label, min, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"));

// bcrypt only uses the first 72 bytes of a password
const newPassword = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long");

exports.register = z.object({
  name: text("Name", 2, 60),
  email,
  password: newPassword,
});

// No length rule on login, so older accounts keep working
exports.login = z.object({
  email,
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
    .max(200),
});

exports.verifyOtp = z.object({
  email,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});

exports.requestOtp = z.object({
  email,
});
exports.loginOtp = z.object({
  email,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});

exports.deleteAccount = z.object({
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
    .max(200),
});

exports.createSession = z
  .object({
    mode: z.enum(["technical", "english"]).default("technical"),
    role: z.string().trim().max(100, "Job role must be at most 100 characters").default(""),
    topic: z.string().trim().max(100, "Topic must be at most 100 characters").default(""),
    difficulty: z.enum(["Beginner", "Intermediate", "Advanced"], { error: "Choose a difficulty" }),
    jobDescription: z.string().trim().max(8000, "Job description must be at most 8000 characters").default(""),
    resumeText: z.string().trim().max(8000, "Resume text must be at most 8000 characters").default(""),
    count: z.coerce.number().int().min(3, "Choose 3 to 10 questions").max(10, "Choose 3 to 10 questions").default(5),
  })
  .superRefine((v, ctx) => {
    if (v.mode !== "technical") return;
    if (v.role.length < 2) ctx.addIssue({ code: "custom", path: ["role"], message: "Job role must be at least 2 characters" });
    else if (v.jobDescription.length < 30) ctx.addIssue({ code: "custom", path: ["jobDescription"], message: "Job description must be at least 30 characters" });
  });

exports.answer = z.object({
  questionId: z
    .string({ error: "questionId is required" })
    .regex(/^[a-f\d]{24}$/i, "Invalid questionId"),
  answer: text("Answer", 10, 5000),
  // Sent only for spoken answers
  seconds: z.number().int().min(1).max(900).optional(),
});
