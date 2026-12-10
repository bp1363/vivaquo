const mongoose = require("mongoose");

const communicationSchema = new mongoose.Schema(
  {
    fluency: Number,
    grammar: Number,
    clarity: Number,
    corrections: [new mongoose.Schema({ said: String, better: String }, { _id: false })],
    tip: String,
  },
  { _id: false },
);

const feedbackSchema = new mongoose.Schema(
  {
    communication: { type: communicationSchema, default: null },
    score: { type: Number, min: 0, max: 10, required: true },
    strengths: [String],
    improvements: [String],
    sampleAnswer: String,
  },
  { _id: false },
);

const deliverySchema = new mongoose.Schema(
  { seconds: Number, words: Number, wordsPerMinute: Number, fillers: Number },
  { _id: false },
);

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  category: String,
  hint: String,
  answer: { type: String, default: null },
  feedback: { type: feedbackSchema, default: null },
  answeredAt: { type: Date, default: null },
  delivery: { type: deliverySchema, default: null },
  followUpTo: { type: mongoose.Schema.Types.ObjectId, default: null },
});

const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    mode: { type: String, enum: ["technical", "english"], default: "technical" },
    topic: { type: String, default: "" },
    role: { type: String, required: true },
    difficulty: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
    jobDescription: { type: String, required: true },
    resumeText: { type: String, default: "" },
    provider: { type: String, enum: ["gemini", "demo"], required: true },
    status: { type: String, enum: ["in-progress", "completed"], default: "in-progress" },
    totalScore: { type: Number, default: null },
    targetQuestionCount: { type: Number, min: 3, max: 10 },
    questionFlowVersion: { type: Number },
    questions: [questionSchema],
  },
  { timestamps: true },
);

sessionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Session", sessionSchema);
