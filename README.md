# Vivaquo: AI Interview Practice

Practice with an adaptive AI interviewer. Add your resume and job description once, answer one question at a time, and receive a detailed review when the interview is complete.

## Features
- Two practice modes: technical interview (role, job description, resume) and English speaking practice (topic and level, no job description needed)
- Email-verified registration using one-time email codes; password or email-code sign-in with JWT and bcrypt password hashing
- Adaptive questions generated one at a time from role, difficulty, job description, resume and interview history (Google Gemini)
- Voice interview starts by itself: the technical question is read aloud and the microphone opens, no warm-up questions
- Accurate transcripts: the browser transcribes live, and your recording is re-transcribed by Gemini when you pause or submit (needs GEMINI_API_KEY); you can edit before submitting
- English coaching: fluency, grammar and clarity scores, cleaner rewrites of your own sentences, pace and filler words
- Resume (PDF or text) based questions and AI follow-ups
- Final interview report with per-answer scores, strengths, improvements and sample answers
- Resume unfinished sessions, history, dashboard statistics
- Dark mode and mobile layout
- Demo mode without an API key (deterministic sample questions and basic word-count scoring; not AI)

## Stack
React, Vite, React Router, Axios | Node.js, Express 5, Mongoose, Zod | MongoDB | Gemini API

## Setup
Requires Node.js 22.12 or newer and a MongoDB connection string.

Server:

    cd server
    npm install
    copy .env.example .env      (macOS/Linux: cp)
    npm run dev

Fill in `MONGO_URI` and `JWT_SECRET` in `.env` first. Add `GEMINI_API_KEY` (from Google AI Studio) for real AI. In development, leave SMTP_HOST empty and sign-in codes print in the server terminal. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM for email OTP. For Gmail, use a Google App Password with 2-Step Verification enabled; do not use your normal Gmail password.

Client, in a second terminal:

    cd client
    npm install
    npm run dev

Open http://localhost:5173

## API
All `/api/sessions` routes need `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | /api/health | Service status |
| POST | /api/resume/extract | Read text from a PDF resume |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Log in |
| GET | /api/auth/me | Current user |
| DELETE | /api/auth/me | Delete account and data (password required) |
| GET | /api/sessions | List (page, limit) |
| POST | /api/sessions | Create session and first question |
| GET | /api/sessions/stats | Dashboard numbers |
| GET | /api/sessions/:id | Session detail |
| POST | /api/sessions/:id/answers | Submit an answer |
| POST | /api/sessions/:id/complete | Finish session |
| DELETE | /api/sessions/:id | Delete session |

## Architecture

    React client -> Express API -> MongoDB
                         |
                         -> Gemini API

Request flow: rate limit and auth, then Zod validation, controller, model. Errors go to one handler.

## Security
- API key stays on the server and is sent in a request header
- Every session query is filtered by the logged-in user
- Input validation, request size limit, Helmet headers, CORS allow list
- Rate limits on login and AI routes
- AI output is validated before saving; user text is sent to the model as data

Known limits: the access token is kept in localStorage (an httpOnly cookie is safer against XSS); OTP email delivery requires configured SMTP; rate limit counters are in memory (single server only); prompt injection can be reduced but not fully prevented.

## Privacy
Resume text and answers are stored in MongoDB and sent to Gemini. Emails and phone numbers are masked on a best-effort basis. In voice mode the browser may send audio to its vendor's speech service. Audio is never sent to this app's server.

## Tests
`npm test` in `server` needs MongoDB on `127.0.0.1:27017`, or set `MONGO_TEST_URI`.
**The test database is dropped.** Its name must contain "test". Gemini calls are faked in tests.

In `client`: `npm run lint` and `npm run build`.

## Deployment
| Part | Host | Settings |
|---|---|---|
| Database | MongoDB Atlas | Allow your server's IP under Network Access |
| Server | Render (root `server`) | Build `npm ci --omit=dev`, start `npm start`, env: NODE_ENV=production, MONGO_URI, JWT_SECRET, GEMINI_API_KEY, CLIENT_URL, TRUST_PROXY=1, SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM |
| Client | Vercel (root `client`) | Env: VITE_API_URL=https://YOUR-SERVER/api |

Set `CLIENT_URL` to the exact client address.

## Roadmap
Password reset via email OTP, managed speech-to-text provider for improved transcription quality, score trend chart, frontend tests.


## Adaptive interview flow

- Session creation generates only the opening question.
- After each submitted answer, the server evaluates the response and either adds one contextual follow-up or generates the next main question.
- The requested number of questions counts main questions; useful follow-ups may be added separately.
- New sessions store a flow version so older saved sessions can continue using their existing question queue.
- The browser reads questions aloud in voice mode after the user starts the session. Detailed feedback is presented in the final summary.

## Public website

The unauthenticated home route is a responsive marketing landing page with product overview, workflow, features, free-beta pricing, FAQ, and account links. Authenticated users continue to land in the existing workspace.

## Free beta controls
`FREE_DAILY_SESSIONS` limits new interviews per user per day (UTC). A failed start is not counted.

## Before a public launch
- Review the Privacy and Terms text, and set `VITE_CONTACT_EMAIL`
- Check the Gemini API terms, data use and limits for your billing tier
- Add email verification and password reset

`POST /api/transcribe` (multipart field `audio`, optional `role`) returns `{ text }`; it needs the AI key and is rate limited.
