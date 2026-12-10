// Offline stand-in used when GEMINI_API_KEY is empty. This is NOT AI.
const bank = [
  ["JavaScript", "Explain the event loop, and how microtasks differ from macrotasks.", "Call stack, queues, promise callbacks."],
  ["React", "When would you use useMemo or useCallback, and when would you avoid them?", "Re-renders, referential equality, cost."],
  ["Node.js", "What is middleware in Express, and how does error handling middleware work?", "next(), order, four arguments."],
  ["MongoDB", "How do indexes improve queries, and what do they cost?", "Read speed, write overhead, explain()."],
  ["Security", "How does JWT authentication work, and what are its risks?", "Signature, expiry, token storage."],
  ["API Design", "How would you design a REST API for a to-do application?", "Resources, methods, status codes."],
  ["Debugging", "Tell me about a hard bug you fixed. How did you find the cause?", "Situation, steps, result."],
  ["Behavioural", "Describe a time you disagreed with a teammate. What did you do?", "Be specific and honest."],
  ["CSS", "How would you make a page work well on both phones and desktops?", "Flexbox, grid, media queries."],
  ["Git", "How do you handle a merge conflict?", "Understand both changes, test."],
];

const english = [
  ["Warm-up", "Tell me about your day so far. What have you done?", "Use past and present tenses."],
  ["Work", "What do you enjoy most about your work or studies, and why?", "Give a reason and an example."],
  ["Experience", "Describe a time you learned something new. How did you do it?", "Start, middle, result."],
  ["Opinion", "Do you think working from home is better than working in an office?", "Say your view, then two reasons."],
  ["Future", "Where do you want to be in five years?", "Use 'I would like to' and 'I plan to'."],
  ["Story", "Tell me about a challenge you solved recently.", "What happened, what you did, the outcome."],
];

exports.question = ({ history = [], mode }) => {
  if (mode === "english") {
    const used = new Set(history.map((item) => item.question || item.text));
    const [category, text, hint] = english.find(([, t]) => !used.has(t)) || english[history.length % english.length];
    return { category, text, hint };
  }
  const used = new Set(history.map((item) => item.question || item.text));
  const next = bank.find(([, text]) => !used.has(text)) || bank[history.length % bank.length];
  const [category, text, hint] = next;
  return { category, text, hint };
};

const FOLLOW_UPS = [
  "Could you walk me through a specific example and explain the result?",
  "What was your own part in that, and why did you choose that approach?",
  "What would you do differently if you did it again?",
];

exports.feedback = ({ answer, allowFollowUp, needNext, history = [], question, mode }) => {
  const words = answer.split(/\s+/).filter(Boolean).length;
  const fillers = (answer.match(/\b(um+|uh+|like|basically|actually|you know)\b/gi) || []).length;
  const flow = Math.min(8, Math.max(2, 4 + Math.round(words / 25) - fillers));
  return {
    communication: {
      fluency: flow,
      grammar: Math.min(8, flow + 1),
      clarity: Math.min(8, Math.max(2, Math.round(words / 15))),
      corrections: [],
      tip: "Demo mode: add GEMINI_API_KEY for real spoken-English feedback.",
    },
    nextQuestion: needNext ? exports.question({ history: [...history, { question }], mode }) : null,
    followUp: allowFollowUp && words >= 7 ? FOLLOW_UPS[history.length % FOLLOW_UPS.length] : null,
    score: Math.min(8, Math.max(1, Math.round(words / 12))),
    strengths: [`Demo mode: you wrote ${words} words.`],
    improvements: ["Add GEMINI_API_KEY to server/.env to get real AI feedback."],
    sampleAnswer: "Sample answers are available only with real AI enabled.",
  };
};
