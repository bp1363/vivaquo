import { useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../api";
import VoiceAnswer from "../components/VoiceAnswer";
import { voiceSupported } from "../hooks/useSpeech";
import { Loading, ErrorState } from "../components/Status";
import useApi from "../hooks/useApi";

const MIN = 10;
const MAX = 5000;
const SKIP_ANSWER = "I don't know the answer to this question.";

// Unsent answers survive a refresh. Storage can be unavailable, so guard it.
const draft = {
  read: (key) => {
    try {
      return sessionStorage.getItem(key) || "";
    } catch {
      return "";
    }
  },
  write: (key, value) => {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      // ignore
    }
  },
};

// Remembers the chosen answer mode. Storage can be unavailable, so guard it.
const prefersVoice = () => {
  try {
    return voiceSupported && localStorage.getItem("vivaquo_mode") !== "type";
  } catch {
    return voiceSupported;
  }
};
const saveMode = (voice) => {
  try {
    localStorage.setItem("vivaquo_mode", voice ? "speak" : "type");
  } catch {
    // ignore
  }
};

function AnswerForm({ sessionId, question, onSaved }) {
  const key = `draft:${question.id}`;
  const [answer, setAnswer] = useState(() => draft.read(key));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    await send(answer);
  };

  const send = async (text) => {
    setError("");
    if (text.trim().length < MIN) {
      setError(`Write at least ${MIN} characters`);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post(`/sessions/${sessionId}/answers`, { questionId: question.id, answer: text });
      draft.write(key, "");
      onSaved(data);
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      <label htmlFor="answer">Your answer</label>
      <textarea
        id="answer"
        rows={8}
        maxLength={MAX}
        value={answer}
        placeholder="Answer as you would in the interview..."
        onChange={(e) => {
          setAnswer(e.target.value);
          draft.write(key, e.target.value);
        }}
      />
      <small className="muted">
        {answer.trim() ? answer.trim().split(/\s+/).length : 0} words
      </small>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={loading}>
        {loading ? "Preparing the next question..." : "Submit answer"}
      </button>
      <button type="button" className="link-button" disabled={loading} onClick={() => send(SKIP_ANSWER)}>
        I don't know, next question
      </button>
    </form>
  );
}

function InterviewRoom({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { data, error, loading, reload, setData } = useApi(`/sessions/${id}`);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState("");
  const [voice, setVoice] = useState(prefersVoice);
  // Arriving from "Start interview" already counts as the click browsers need before speaking
  const [started, setStarted] = useState(Boolean(location.state?.autoStart));

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { session } = data;
  if (session.status === "completed") return <Navigate to={`/summary/${id}`} replace />;

  const { questions } = session;
  const question = questions.find((item) => !item.feedback);
  if (!question) return <Loading text="Preparing your next question..." />;
  const mainAnswered = questions.filter((item) => !item.isFollowUp && item.feedback).length;
  const targetCount = session.targetQuestionCount || 5;

  const finish = async () => {
    if (!window.confirm("Finish this interview now? Any remaining questions will be skipped.")) return;
    setFinishing(true);
    setFinishError("");
    try {
      await api.post(`/sessions/${id}/complete`);
      navigate(`/summary/${id}`);
    } catch (err) {
      setFinishError(errorMessage(err));
      setFinishing(false);
    }
  };

  const saved = (next) => {
    setData(next);
    // Keep the interview in its current voice mode. The next VoiceAnswer instance
    // will automatically read the newly generated question after the first user gesture.
  };

  return (
    <>
      <div className="page-heading interview-heading">
        <div>
          <p className="eyebrow">{session.mode === "english" ? "ENGLISH SPEAKING PRACTICE" : "LIVE AI INTERVIEW"} · {session.difficulty.toUpperCase()}</p>
          <h1>{session.role}</h1>
          <p>{session.mode === "english" ? "Speak naturally. You get feedback on fluency, grammar and clarity." : "Technical questions that adapt to your answers. Speak naturally, we also coach your English."}</p>
        </div>
        <button className="btn btn-secondary" onClick={finish} disabled={finishing || !session.answeredCount}>
          {finishing ? "Finishing..." : "End interview"}
        </button>
      </div>

      {session.provider === "demo" && (
        <p className="notice">Demo mode is active. Add GEMINI_API_KEY to enable adaptive AI questions and real feedback.</p>
      )}
      {finishError && <p className="form-error" role="alert">{finishError}</p>}

      <div className="interview-progress panel">
        <div className="progress-copy">
          <div><strong>{question.isFollowUp ? "Follow-up question" : `Question ${Math.min(mainAnswered + 1, targetCount)} of ${targetCount}`}</strong><span>{mainAnswered} main questions completed</span></div>
          <span className="pill">{question.isFollowUp ? "Follow-up" : question.category}</span>
        </div>
        <div className="progress-track"><span style={{ width: `${Math.min(100, (mainAnswered / targetCount) * 100)}%` }} /></div>
      </div>

      {voiceSupported ? (
        <div className="mode-switch" role="group" aria-label="Answer mode">
          {[[true, "Voice interview"], [false, "Type answer"]].map(([value, label]) => (
            <button
              key={label}
              className={voice === value ? "active" : ""}
              aria-pressed={voice === value}
              onClick={() => {
                setVoice(value);
                saveMode(value);
                setStarted(false);
              }}
            >{label}</button>
          ))}
        </div>
      ) : <p className="notice">Voice mode needs a supported browser such as Chrome or Edge. You can type your answers here.</p>}

      <article className="panel interview-question-panel">
        <div className="question-kicker"><span className="live-dot" /> {session.mode === "english" ? "VIVAQUO SPEAKING COACH" : "VIVAQUO INTERVIEWER"}</div>
        <h2 className="question">{question.text}</h2>
        {question.hint && <details><summary>Need a small hint?</summary><p>{question.hint}</p></details>}

        {voice ? (
          <VoiceAnswer
            key={question.id}
            sessionId={id}
            question={question}
            role={session.role}
            autoStart={started}
            onBegin={() => setStarted(true)}
            onSaved={saved}
          />
        ) : (
          <AnswerForm key={question.id} sessionId={id} question={question} onSaved={saved} />
        )}
      </article>
      <p className="interview-note"><strong>Take your time.</strong> Your detailed feedback and performance report will be revealed when the interview is complete.</p>
    </>
  );
}

export default function Interview() {
  const { id } = useParams();
  // The key resets local state when moving between sessions
  return <InterviewRoom key={id} id={id} />;
}
