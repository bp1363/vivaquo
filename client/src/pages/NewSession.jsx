import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Code2, MessagesSquare } from "lucide-react";
import api, { errorMessage } from "../api";

const TOPICS = ["Self-introduction", "Daily life and hobbies", "Work and career", "HR interview answers", "Travel and culture", "Opinions and debates", "Telling stories", "Meetings and teamwork"];

const MIN_JD = 30;
const MAX_JD = 8000;

export default function NewSession() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ mode: "technical", topic: "", role: "", difficulty: "Intermediate", count: 5, jobDescription: "", resumeText: "" });
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const english = form.mode === "english";
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const uploadResume = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // allows choosing the same file again
    if (!file) return;
    setError("");
    setReading(true);
    try {
      const body = new FormData();
      body.append("resume", file);
      const { data } = await api.post("/resume/extract", body);
      setForm((f) => ({ ...f, resumeText: data.text }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setReading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!english && form.jobDescription.trim().length < MIN_JD) {
      setError(`Job description must be at least ${MIN_JD} characters`);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/sessions", form);
      navigate(`/interview/${data.session.id}`, { state: { autoStart: true } });
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">NEW INTERVIEW</p>
          <h1>Set up your session</h1>
          <p>Practice technical interviews or spoken English. Questions are asked one at a time, out loud.</p>
        </div>
      </div>

      <form className="panel form" onSubmit={submit}>
        <div className="mode-cards" role="group" aria-label="Practice type">
          {[
            ["technical", Code2, "Technical interview", "Role-based questions from your job description and resume."],
            ["english", MessagesSquare, "English speaking practice", "Friendly conversation topics to build fluency and confidence."],
          ].map(([value, Icon, title, text]) => (
            <button type="button" key={value} className={form.mode === value ? "active" : ""} aria-pressed={form.mode === value} onClick={() => setForm({ ...form, mode: value })}>
              <Icon size={22} /><strong>{title}</strong><span>{text}</span>
            </button>
          ))}
        </div>

        {english ? (
          <>
            <label htmlFor="topic">Topic (optional)</label>
            <input id="topic" name="topic" list="topics" value={form.topic} onChange={change} placeholder="Choose one or type your own" maxLength={100} />
            <datalist id="topics">{TOPICS.map((t) => <option key={t} value={t} />)}</datalist>
          </>
        ) : (
          <>
            <label htmlFor="role">Job role</label>
            <input id="role" name="role" value={form.role} onChange={change} placeholder="e.g. MERN Stack Developer" minLength={2} maxLength={100} required />
          </>
        )}

        <div className="form-row">
          <div>
            <label htmlFor="difficulty">{english ? "English level" : "Difficulty"}</label>
            <select id="difficulty" name="difficulty" value={form.difficulty} onChange={change}>
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
          <div>
            <label htmlFor="count">Questions</label>
            <select id="count" name="count" value={form.count} onChange={change}>
              {[3, 5, 8, 10].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>

        {!english && (
          <>
            <label htmlFor="jobDescription">Job description</label>
            <textarea id="jobDescription" name="jobDescription" value={form.jobDescription} onChange={change} rows={9} maxLength={MAX_JD} placeholder="Paste the job description here..." required />
            <small className="muted">
              {form.jobDescription.length}/{MAX_JD}
            </small>

            <label htmlFor="resume">Resume (PDF, up to 2 MB, optional)</label>
            <input id="resume" type="file" accept="application/pdf" onChange={uploadResume} disabled={reading} />
            <label htmlFor="resumeText">Resume text</label>
            <textarea id="resumeText" name="resumeText" value={form.resumeText} onChange={change} rows={6} maxLength={8000} placeholder={reading ? "Reading your resume..." : "Upload a PDF or paste your resume here"} />
            <small className="muted">
              Your resume and job description are used throughout this session. Emails and phone numbers are masked; remove other private details.
            </small>
          </>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={loading || reading}>
          {loading ? "Preparing your first question..." : "Start interview"}
        </button>
      </form>
    </>
  );
}
