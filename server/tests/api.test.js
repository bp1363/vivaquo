// Integration tests. Needs a MongoDB server; the test database is DROPPED.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
process.env.MONGO_URI = process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ai-interview-test";
process.env.GEMINI_API_KEY = "";
process.env.FREE_DAILY_SESSIONS = "2";

const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");

const jd = "We need a MERN developer with React, Node.js, Express and MongoDB experience.";
const answer = "Middleware functions run in order and call next to pass control along the chain.";
let alice, bob, session;

const as = (token) => ({ Authorization: `Bearer ${token}` });
const register = async (email) => {
  await request(app).post("/api/auth/register")
    .send({ name: "Test User", email, password: "password123" }).expect(202);
  return request(app).post("/api/auth/verify-email").send({ email, code: "123456" }).expect(200);
};

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  assert.match(mongoose.connection.name, /test/, "Refusing to drop a non-test database");
  await mongoose.connection.dropDatabase();
  await User.init();
});

after(async () => {
  await mongoose.disconnect();
});

test("health check", async () => {
  const res = await request(app).get("/api/health").expect(200);
  assert.equal(res.body.ai, "demo");
});

test("register, login and me", async () => {
  alice = (await register("alice@example.com")).body.token;
  bob = (await register("bob@example.com")).body.token;
  await request(app).post("/api/auth/register").send({ name: "Test User", email: "ALICE@example.com", password: "password123" }).expect(409);

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "alice@example.com", password: "password123" })
    .expect(200);
  assert.equal(login.body.user.password, undefined);

  await request(app).get("/api/auth/me").set(as(alice)).expect(200);
});

test("rejects bad input and bad credentials", async () => {
  await request(app).post("/api/auth/register").send({ name: "A", email: "x", password: "1" }).expect(400);
  await request(app).post("/api/auth/login").send({ email: { $ne: null }, password: "x" }).expect(400);
  await request(app).post("/api/auth/login").send({ email: "alice@example.com", password: "wrong" }).expect(401);
  await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad").expect(400);
  await request(app).get("/api/sessions").expect(401);
  await request(app).get("/api/sessions").set(as("bad.token.here")).expect(401);
  await request(app).post("/api/sessions").set(as(alice)).send({ role: "Dev" }).expect(400);
  await request(app).get("/api/nothing").expect(404);
});

test("creates a session", async () => {
  const res = await request(app)
    .post("/api/sessions")
    .set(as(alice))
    .send({ role: "MERN Developer", difficulty: "Intermediate", jobDescription: jd, count: 3 })
    .expect(201);
  session = res.body.session;
  assert.equal(session.questions.length, 1, "only the first question is generated at session creation");
  assert.equal(session.targetQuestionCount, 3);
  assert.equal(session.status, "in-progress");
});

test("another user cannot access the session", async () => {
  const base = `/api/sessions/${session.id}`;
  await request(app).get(base).set(as(bob)).expect(404);
  await request(app).delete(base).set(as(bob)).expect(404);
  await request(app).post(`${base}/complete`).set(as(bob)).expect(404);
  await request(app)
    .post(`${base}/answers`)
    .set(as(bob))
    .send({ questionId: session.questions[0].id, answer })
    .expect(404);
  await request(app).get("/api/sessions/not-an-id").set(as(alice)).expect(404);
});

test("answers once, completes and reports stats", async () => {
  const base = `/api/sessions/${session.id}`;
  await request(app).post(`${base}/complete`).set(as(alice)).expect(400);

  const body = { questionId: session.questions[0].id, answer };
  const res = await request(app).post(`${base}/answers`).set(as(alice)).send(body).expect(200);
  assert.ok(res.body.session.questions[0].feedback.score >= 1);
  assert.equal(res.body.session.questions.length, 2, "next question is generated only after the answer");
  await request(app).post(`${base}/answers`).set(as(alice)).send(body).expect(409);

  const done = await request(app).post(`${base}/complete`).set(as(alice)).expect(200);
  assert.equal(done.body.session.status, "completed");
  await request(app)
    .post(`${base}/answers`)
    .set(as(alice))
    .send({ questionId: session.questions[0].id, answer })
    .expect(409);

  const stats = await request(app).get("/api/sessions/stats").set(as(alice)).expect(200);
  assert.equal(stats.body.totalSessions, 1);
  assert.equal(stats.body.questionsAnswered, 1);
  assert.equal(stats.body.averageScore, done.body.session.totalScore);
});

test("spoken answer records delivery and adds one follow-up", async () => {
  const created = await request(app)
    .post("/api/sessions")
    .set(as(bob))
    .send({
      role: "MERN Developer",
      difficulty: "Beginner",
      jobDescription: jd,
      count: 3,
      resumeText: "Built a booking app. Contact me at bob@mail.com or +91 98765 43210.",
    })
    .expect(201);
  const base = `/api/sessions/${created.body.session.id}`;
  const stored = await mongoose.model("Session").findById(created.body.session.id);
  assert.ok(!/bob@mail|98765/.test(stored.resumeText));

  const send = (questionId) =>
    request(app)
      .post(`${base}/answers`)
      .set(as(bob))
      .send({ questionId, answer: "Um, basically I used middleware in my project", seconds: 4 })
      .expect(200);

  const first = (await send(created.body.session.questions[0].id)).body.session;
  assert.equal(first.questions.length, 2);
  assert.equal(first.questions[1].isFollowUp, true);
  assert.equal(first.questions[0].delivery.wordsPerMinute, 120);
  assert.equal(first.questions[0].delivery.fillers, 2);

  const second = (await send(first.questions[1].id)).body.session;
  assert.equal(second.questions.length, 3, "answering a follow-up generates the next main question");
  assert.equal(second.questions[2].isFollowUp, false);
});

test("reads a PDF resume and rejects other files", async () => {
  const stream = "BT /F1 12 Tf 20 700 Td (React developer with Node and MongoDB projects, mail me a@b.com today) Tj ET";
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
    `<</Length ${stream.length}>>stream\n${stream}\nendstream`,
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
  ];
  const body = objects.map((o, i) => `${i + 1} 0 obj${o}endobj`).join("\n");
  const pdf = Buffer.from(`%PDF-1.4\n${body}\ntrailer<</Root 1 0 R/Size 6>>\n%%EOF`);
  const upload = (buffer) =>
    request(app).post("/api/resume/extract").set(as(alice)).attach("resume", buffer, "cv.pdf");

  const res = await upload(pdf).expect(200);
  assert.match(res.body.text, /React developer/);
  assert.match(res.body.text, /\[email\]/);
  await upload(Buffer.from("not a pdf")).expect(400);
  await upload(Buffer.alloc(3 * 1024 * 1024)).expect(400);
  await request(app).post("/api/resume/extract").expect(401);
});

test("lists and deletes", async () => {
  const list = await request(app).get("/api/sessions?page=1&limit=5").set(as(alice)).expect(200);
  assert.equal(list.body.total, 1);
  await request(app).delete(`/api/sessions/${session.id}`).set(as(alice)).expect(204);
  await request(app).get(`/api/sessions/${session.id}`).set(as(alice)).expect(404);
});

test("a full interview ends by itself after the last answer", async () => {
  const token = (await register("flow@example.com")).body.token;
  const start = () =>
    request(app)
      .post("/api/sessions")
      .set(as(token))
      .send({ role: "Developer", difficulty: "Beginner", jobDescription: jd, count: 3 });
  let current = (await start().expect(201)).body.session;
  let turns = 0;
  while (current.status === "in-progress" && turns < 10) {
    const open = current.questions.filter((q) => !q.feedback);
    assert.equal(open.length, 1, "exactly one open question");
    const res = await request(app)
      .post(`/api/sessions/${current.id}/answers`)
      .set(as(token))
      .send({ questionId: open[0].id, answer: "I do not know this one" })
      .expect(200);
    current = res.body.session;
    turns += 1;
  }
  assert.equal(current.status, "completed");
  assert.equal(new Set(current.questions.map((q) => q.text)).size, current.questions.length);
  assert.ok(current.questions.filter((q) => !q.isFollowUp).length === 3);

  // Daily free limit
  await start().expect(201);
  await start().expect(429);

  const remove = (password) =>
    request(app).delete("/api/auth/me").set(as(token)).send({ password });
  await remove("wrong-password").expect(403);
  await remove("password123").expect(204);
  assert.equal(await mongoose.model("Session").countDocuments({ _id: current.id }), 0);
  await request(app).get("/api/auth/me").set(as(token)).expect(401);
});

test("unverified accounts: password login resends a code and says why", async () => {
  const email = "pending@example.com";
  await request(app).post("/api/auth/register").send({ name: "Pending", email, password: "password123" }).expect(202);
  const res = await request(app).post("/api/auth/login").send({ email, password: "password123" }).expect(403);
  assert.equal(res.body.code, "EMAIL_NOT_VERIFIED");
  await request(app).post("/api/auth/login-otp/request").send({ email }).expect(200); // not verified: still generic
  await request(app).post("/api/auth/resend-verification").send({ email }).expect(200);
  await request(app).post("/api/auth/verify-email").send({ email, code: "000000" }).expect(400);
  await request(app).post("/api/auth/verify-email").send({ email, code: "123456" }).expect(200);
});

test("email code sign-in gives the same answer for unknown emails", async () => {
  const a = await request(app).post("/api/auth/login-otp/request").send({ email: "nobody@example.com" }).expect(200);
  const b = await request(app).post("/api/auth/login-otp/request").send({ email: "alice@example.com" }).expect(200);
  assert.deepEqual(a.body, b.body);
  await request(app).post("/api/auth/login-otp/verify").send({ email: "alice@example.com", code: "000000" }).expect(400);
  const ok = await request(app).post("/api/auth/login-otp/verify").send({ email: "alice@example.com", code: "123456" }).expect(200);
  await request(app).get("/api/auth/me").set(as(ok.body.token)).expect(200);
});

test("transcribe needs login and a configured AI key", async () => {
  await request(app).post("/api/transcribe").expect(401);
  const res = await request(app).post("/api/transcribe").set(as(alice)).attach("audio", Buffer.alloc(2000), { filename: "a.webm", contentType: "audio/webm" });
  assert.equal(res.status, 501);
});

test("answers include spoken-English feedback", async () => {
  const token = (await register("comm@example.com")).body.token;
  const created = await request(app).post("/api/sessions").set(as(token))
    .send({ role: "Developer", difficulty: "Beginner", jobDescription: jd, count: 3 }).expect(201);
  const s = created.body.session;
  assert.ok(!/introduce yourself|tell me about yourself/i.test(s.questions[0].text));
  const res = await request(app).post(`/api/sessions/${s.id}/answers`).set(as(token))
    .send({ questionId: s.questions[0].id, answer: "Middleware runs in order and calls next to continue the chain.", seconds: 8 }).expect(200);
  const done = res.body.session.questions.find((q) => q.feedback);
  assert.ok(done.feedback.communication.fluency >= 0);
  assert.ok(res.body.session.communication.fluency >= 0);
});

test("English practice mode needs no job description and asks no technical questions", async () => {
  const token = (await register("english@example.com")).body.token;
  const res = await request(app).post("/api/sessions").set(as(token))
    .send({ mode: "english", topic: "Daily life", difficulty: "Beginner", count: 3 }).expect(201);
  const s = res.body.session;
  assert.equal(s.mode, "english");
  assert.equal(s.role, "Daily life");
  assert.ok(!/event loop|middleware|useMemo/i.test(s.questions[0].text));
  const done = await request(app).post(`/api/sessions/${s.id}/answers`).set(as(token))
    .send({ questionId: s.questions[0].id, answer: "This morning I woke up early and I made breakfast for my family.", seconds: 9 }).expect(200);
  assert.equal(done.body.session.mode, "english");
  assert.ok(done.body.session.communication.fluency >= 0);
  // technical mode still requires a job description
  await request(app).post("/api/sessions").set(as(token)).send({ difficulty: "Beginner", role: "Dev" }).expect(400);
  await request(app).post("/api/sessions").set(as(token)).send({ mode: "english", difficulty: "Wrong" }).expect(400);
});
