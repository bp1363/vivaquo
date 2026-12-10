import { Link, Navigate, useParams } from "react-router-dom";
import Delivery from "../components/Delivery";
import Feedback from "../components/Feedback";
import Meter from "../components/Meter";
import { Loading, ErrorState } from "../components/Status";
import useApi from "../hooks/useApi";

export default function SessionSummary() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/sessions/${id}`);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { session } = data;
  if (session.status !== "completed") return <Navigate to={`/interview/${id}`} replace />;

  const done = session.questions.filter((q) => q.feedback);
  const weakest = [...done].sort((a, b) => a.feedback.score - b.feedback.score);
  const strongest = [...weakest].reverse();
  const top = (list, key) => [...new Set(list.map((q) => q.feedback[key][0]).filter(Boolean))].slice(0, 3);
  const spoken = done.filter((q) => q.delivery);
  const sum = (key) => spoken.reduce((total, q) => total + q.delivery[key], 0);

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">SESSION SUMMARY</p>
          <h1>{session.role}</h1>
          <p>
            {session.mode === "english" ? "English practice · " : ""}{session.difficulty} · {session.answeredCount} of {session.questionCount} answered
          </p>
        </div>
        <Link className="btn btn-primary" to="/new-session">
          New interview
        </Link>
      </div>

      {session.provider === "demo" && (
        <p className="notice">Demo mode: this score is not an AI evaluation.</p>
      )}

      <div className="score-hero">
        <div className="panel center">
          <p className="big-score">{session.totalScore}/10</p>
          <p>{session.mode === "english" ? "Overall English score" : "Technical score"}</p>
          <small className="muted">Average of your answered questions</small>
        </div>
        {session.communication && (
          <div className="panel comm-summary">
            <h4>Communication and English</h4>
            <Meter label="Fluency" value={session.communication.fluency} />
            <Meter label="Grammar" value={session.communication.grammar} />
            <Meter label="Clarity" value={session.communication.clarity} />
            {session.communication.wordsPerMinute != null && (
              <p className="muted">
                {session.communication.wordsPerMinute} words/min · {session.communication.fillers} filler words
              </p>
            )}
          </div>
        )}
      </div>

      <div className="report-grid">
        {[
          ["What went well", top(strongest, "strengths")],
          ["Work on next", top(weakest, "improvements")],
        ].map(
          ([title, items]) =>
            items.length > 0 && (
              <section className="panel" key={title}>
                <h4>{title}</h4>
                <ul>
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ),
        )}
        {spoken.length > 0 && (
          <section className="panel">
            <h4>Speaking</h4>
            <ul>
              <li>{Math.round((sum("words") / sum("seconds")) * 60)} words per minute</li>
              <li>{sum("fillers")} filler words (approximate)</li>
              <li>{sum("seconds")} seconds of speaking</li>
            </ul>
          </section>
        )}
      </div>

      <h2 className="section-title">Question by question</h2>
      {session.questions.map((q, i) => (
        <details className="panel" key={q.id}>
          <summary>
            {i + 1}. {q.text} <span className="pill">{q.feedback ? `${q.feedback.score}/10` : "Skipped"}</span>
          </summary>
          {q.feedback && (
            <>
              <h4>Your answer</h4>
              <p className="prewrap">{q.answer}</p>
              <Delivery delivery={q.delivery} />
              <Feedback feedback={q.feedback} english={session.mode === "english"} />
            </>
          )}
        </details>
      ))}
    </>
  );
}
