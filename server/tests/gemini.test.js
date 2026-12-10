// The real Gemini API is not called: fetch is replaced with a fake
const { test } = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
process.env.MONGO_URI = "mongodb://unused/test";
process.env.GEMINI_API_KEY = "fake-key";

const ai = require("../src/services/ai");

const reply = (value) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }));
const good = { score: 7, strengths: ["Clear"], improvements: ["Add an example"], sampleAnswer: "..." };

test("sends the key in a header and parses the reply", async (t) => {
  const fake = t.mock.method(global, "fetch", async () => reply(good));
  assert.deepEqual(await ai.evaluateAnswer({ answer: "x" }), good);
  const [url, options] = fake.mock.calls[0].arguments;
  assert.ok(!url.includes("fake-key"));
  assert.equal(options.headers["x-goog-api-key"], "fake-key");
});

test("retries invalid output, then succeeds", async (t) => {
  let calls = 0;
  t.mock.method(console, "error", () => {});
  t.mock.method(global, "fetch", async () => reply(++calls === 1 ? { score: 99 } : good));
  assert.equal((await ai.evaluateAnswer({ answer: "x" })).score, 7);
  assert.equal(calls, 2);
});

test("maps quota errors to 503", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(global, "fetch", async () => new Response("{}", { status: 429 }));
  await assert.rejects(ai.evaluateAnswer({ answer: "x" }), { status: 503 });
});

test("transcribe sends audio inline and returns plain text", async (t) => {
  const fake = t.mock.method(global, "fetch", async () =>
    new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: " I built a MERN app. " }] } }] })),
  );
  const gemini = require("../src/services/gemini");
  assert.equal(await gemini.transcribe(Buffer.from("abc"), "audio/webm", "Developer"), "I built a MERN app.");
  const body = JSON.parse(fake.mock.calls[0].arguments[1].body);
  assert.equal(body.contents[0].parts[1].inlineData.mimeType, "audio/webm");
});
