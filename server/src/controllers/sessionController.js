const mongoose = require("mongoose");
const Session = require("../models/Session");
const ai = require("../services/ai");
const usage = require("../services/usage");
const measureDelivery = require("../services/delivery");
const { redact } = require("../services/resume");
const AppError = require("../utils/AppError");

const average = (numbers) =>
  numbers.length ? Math.round((numbers.reduce((a, b) => a + b, 0) / numbers.length) * 10) / 10 : null;

const answered = (session) => session.questions.filter((q) => q.answeredAt);

const MAX_FOLLOW_UPS = 3;

// Follow-up questions are stored at the end but shown right after their parent
const ordered = (questions) =>
  questions
    .filter((q) => !q.followUpTo)
    .flatMap((q) => [q, ...questions.filter((f) => String(f.followUpTo) === String(q._id))]);

const summary = (s) => ({
  id: String(s._id),
  mode: s.mode || "technical",
  topic: s.topic || "",
  role: s.role,
  difficulty: s.difficulty,
  provider: s.provider,
  status: s.status,
  totalScore: s.totalScore,
  questionCount: s.questions.length,
  targetQuestionCount: s.targetQuestionCount || s.questions.length,
  answeredCount: answered(s).length,
  createdAt: s.createdAt,
});

// Average spoken-English scores across the answers that have them
const communicationSummary = (s) => {
  const parts = answered(s).filter((q) => q.feedback?.communication);
  if (!parts.length) return null;
  const mean = (key) => average(parts.map((q) => q.feedback.communication[key]));
  const spoken = answered(s).filter((q) => q.delivery);
  return {
    fluency: mean("fluency"),
    grammar: mean("grammar"),
    clarity: mean("clarity"),
    wordsPerMinute: spoken.length ? Math.round(average(spoken.map((q) => q.delivery.wordsPerMinute))) : null,
    fillers: spoken.reduce((sum, q) => sum + q.delivery.fillers, 0),
  };
};

const detail = (s) => ({
  ...summary(s),
  communication: communicationSummary(s),
  jobDescription: s.jobDescription,
  hasResume: Boolean(s.resumeText),
  questions: ordered(s.questions).map((q) => ({
    id: String(q._id),
    text: q.text,
    category: q.category,
    hint: q.hint,
    answer: q.answer,
    feedback: q.feedback,
    delivery: q.delivery,
    isFollowUp: Boolean(q.followUpTo),
  })),
});

// Filtering by user means nobody can read another user's session
async function findOwned(req) {
  const { id } = req.params;
  const session = mongoose.isValidObjectId(id)
    ? await Session.findOne({ _id: id, user: req.userId })
    : null;
  if (!session) throw new AppError(404, "Session not found");
  return session;
}

exports.create = async (req, res) => {
  const body = { ...req.body, resumeText: redact(req.body.resumeText) };
  const english = body.mode === "english";
  // English practice has no job: the topic stands in for the role and description
  const input = english
    ? {
        ...body,
        role: body.topic || "English speaking practice",
        jobDescription: `Spoken English practice${body.topic ? `. Topic: ${body.topic}` : ""}`,
        resumeText: "",
      }
    : body;
  const { mode, topic, role, difficulty, jobDescription, resumeText, count } = input;

  await usage.reserve(req.userId);
  let session;
  try {
    const firstQuestion = await ai.generateQuestion({ ...input, history: [] });
    session = await Session.create({
      user: req.userId,
      mode,
      topic,
      role,
      difficulty,
      jobDescription,
      resumeText,
      provider: ai.provider,
      targetQuestionCount: count,
      questionFlowVersion: 2,
      questions: [firstQuestion],
    });
  } catch (err) {
    await usage.refund(req.userId); // a failed start should not use up the free limit
    throw err;
  }
  res.status(201).json({ session: detail(session) });
};

exports.list = async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const filter = { user: req.userId };

  const [sessions, total] = await Promise.all([
    Session.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Session.countDocuments(filter),
  ]);

  res.json({
    sessions: sessions.map(summary),
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    total,
  });
};

exports.stats = async (req, res) => {
  const sessions = await Session.find({ user: req.userId }).sort({ createdAt: -1 });
  const scores = sessions.filter((s) => s.status === "completed").map((s) => s.totalScore);

  res.json({
    totalSessions: sessions.length,
    completedSessions: scores.length,
    averageScore: average(scores),
    bestScore: scores.length ? Math.max(...scores) : null,
    questionsAnswered: sessions.reduce((sum, s) => sum + answered(s).length, 0),
    recent: sessions.slice(0, 5).map(summary),
  });
};

exports.getOne = async (req, res) => {
  res.json({ session: detail(await findOwned(req)) });
};

exports.answer = async (req, res) => {
  const { questionId, answer, seconds } = req.body;
  const session = await findOwned(req);
  if (session.status === "completed") throw new AppError(409, "This session is already completed");

  const index = session.questions.findIndex((q) => String(q._id) === questionId);
  if (index === -1) throw new AppError(404, "Question not found");
  const question = session.questions[index];
  if (question.answeredAt) throw new AppError(409, "This question is already answered");
  // New adaptive sessions expose one active question. Older saved sessions keep their original queue.
  const adaptiveFlow = session.questionFlowVersion === 2;
  if (adaptiveFlow && session.questions.some((q, i) => i !== index && !q.answeredAt)) {
    throw new AppError(409, "Answer the current question before continuing");
  }

  // Older saved sessions already have their full question list
  const legacyWaiting = session.questions.some((q, i) => i !== index && !q.answeredAt);
  const followUps = session.questions.filter((q) => q.followUpTo).length;
  const mainCount = session.questions.length - followUps;
  const allowFollowUp = !question.followUpTo && followUps < MAX_FOLLOW_UPS;
  const needNext = adaptiveFlow && mainCount < session.targetQuestionCount;

  const context = {
    mode: session.mode || "technical",
    topic: session.topic,
    role: session.role,
    difficulty: session.difficulty,
    jobDescription: session.jobDescription,
    resumeText: session.resumeText,
    history: session.questions
      .filter((q, i) => i !== index && q.answeredAt)
      .map((q) => ({ question: q.text, answer: q.answer.slice(0, 600), category: q.category })),
  };

  const delivery = seconds ? measureDelivery(answer, seconds) : null;

  // One AI call returns the feedback and the possible next question
  const { followUp, nextQuestion: planned, ...feedback } = await ai.evaluateAnswer({
    ...context,
    spoken: Boolean(seconds),
    delivery: delivery && { wordsPerMinute: delivery.wordsPerMinute, fillerWords: delivery.fillers },
    allowFollowUp,
    needNext,
    question: question.text,
    answer,
  });

  let next = null;
  if (allowFollowUp && followUp) {
    next = { text: followUp, category: "Follow-up", hint: "", followUpTo: question._id };
  } else if (needNext) {
    next =
      planned ||
      (await ai.generateQuestion({
        ...context,
        history: [...context.history, { question: question.text, answer, category: question.category }],
      }));
  }

  const path = `questions.${index}`;
  const set = {
    [`${path}.answer`]: answer,
    [`${path}.feedback`]: feedback,
    [`${path}.answeredAt`]: new Date(),
    [`${path}.delivery`]: delivery,
  };
  if (next) {
    // Written by position: $push on "questions" conflicts with the $set above in MongoDB
    set[`questions.${session.questions.length}`] = { _id: new mongoose.Types.ObjectId(), ...next };
  } else if (!legacyWaiting) {
    set.status = "completed";
    set.totalScore = average([...answered(session).map((q) => q.feedback.score), feedback.score]);
  }

  // The filter makes the write conditional, so a double submit cannot overwrite
  const result = await Session.updateOne(
    { _id: session._id, status: "in-progress", [`${path}.answeredAt`]: null },
    { $set: set },
  );
  if (!result.modifiedCount) throw new AppError(409, "This question can no longer be answered");

  res.json({ session: detail(await findOwned(req)) });
};

exports.complete = async (req, res) => {
  const session = await findOwned(req);
  if (session.status !== "completed") {
    const scores = answered(session).map((q) => q.feedback.score);
    if (!scores.length) throw new AppError(400, "Answer at least one question first");

    session.status = "completed";
    session.totalScore = average(scores);
    await session.save();
  }
  res.json({ session: detail(session) });
};

exports.remove = async (req, res) => {
  const session = await findOwned(req);
  await session.deleteOne();
  res.status(204).end();
};
