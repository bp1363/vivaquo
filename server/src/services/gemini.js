const env = require("../config/env");
const AppError = require("../utils/AppError");

const ATTEMPTS = 3;
const TIMEOUT_MS = 60000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callOnce(system, task, input) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL,
  )}:generateContent`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: `${system}\n\n${task}` }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: JSON.stringify(input) }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(
      `Gemini ${res.status}: ${body.error?.message || res.statusText}`,
    );

    error.upstream = res.status;
    throw error;
  }

  const data = await res.json();

  const text = (data.candidates?.[0]?.content?.parts || [])
    .filter((part) => !part.thought)
    .map((part) => part.text || "")
    .join("");

  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }
}

exports.generateJson = async (system, task, input, schema) => {
  let lastError;

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const result = await callOnce(system, task, input);
      return schema.parse(result);
    } catch (err) {
      lastError = err;

      console.error(
        `AI attempt ${attempt}/${ATTEMPTS} failed:`,
        err.message.slice(0, 300),
      );

      const status = err.upstream;

      // Don't retry permanent client errors, except rate limits.
      const permanent =
        status && status >= 400 && status < 500 && status !== 429;

      if (permanent) break;

      if (attempt < ATTEMPTS) {
        // Exponential backoff: 2 seconds, then 4 seconds.
        const delay = 2000 * Math.pow(2, attempt - 1);
        await sleep(delay);
      }
    }
  }

  if (lastError?.upstream === 429) {
    throw new AppError(
      503,
      "AI service is temporarily busy or rate-limited. Please try again shortly.",
    );
  }

  if (lastError?.upstream === 503) {
    throw new AppError(
      503,
      "Gemini is temporarily experiencing high demand. Please try again shortly.",
    );
  }

  if (lastError?.name === "TimeoutError" || lastError?.name === "AbortError") {
    throw new AppError(504, "AI response took too long. Please try again.");
  }

  throw new AppError(
    502,
    "The AI service could not generate your interview questions. Please try again.",
  );
};

// Speech to text for a recorded answer. Returns plain text.
exports.transcribe = async (buffer, mimeType, role = "") => {
  const prompt = [
    "Transcribe this recording word for word. The speaker is a job candidate answering an interview question, usually in Indian English, sometimes mixing in Hindi words (write those in Roman letters).",
    role ? `The interview is for: ${role}.` : "",
    "Spell technical terms correctly (for example React, Node.js, Express, MongoDB, REST API, JWT, Docker).",
    "Do not summarise, translate, correct grammar or add anything. Leave out only meaningless fillers such as uh and um.",
    "Reply with the transcript text only. If there is no speech, reply with an empty string.",
  ]
    .filter(Boolean)
    .join(" ");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [
        { role: "user", parts: [{ text: prompt }, { inlineData: { mimeType, data: buffer.toString("base64") } }] },
      ],
      generationConfig: { temperature: 0 },
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    console.error(`Gemini transcribe ${res.status}: ${String(body.error?.message || res.statusText).slice(0, 300)}`);
    throw new AppError(res.status === 429 ? 503 : 502, "Could not transcribe the recording");
  }
  const data = await res.json();
  return (data.candidates?.[0]?.content?.parts || [])
    .filter((part) => !part.thought)
    .map((part) => part.text || "")
    .join("")
    .trim();
};
