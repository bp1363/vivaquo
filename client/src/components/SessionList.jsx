import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";

const sessionPath = (s) => `/${s.status === "completed" ? "summary" : "interview"}/${s.id}`;

export default function SessionList({ sessions, onDelete, busyId }) {
  return (
    <ul className="session-list">
      {sessions.map((s) => (
        <li key={s.id} className="session-row">
          <Link to={sessionPath(s)} className="session-link">
            <div>
              <strong>{s.role}</strong>
              <span className="muted">
                {s.mode === "english" ? "English · " : ""}{s.difficulty} · {new Date(s.createdAt).toLocaleDateString()} · {s.answeredCount} answered
                {s.provider === "demo" ? " · Demo" : ""}
              </span>
            </div>
            <span className={`pill ${s.status}`}>
              {s.status === "completed" ? `${s.totalScore}/10` : "Resume"}
            </span>
          </Link>
          {onDelete && (
            <button
              className="icon-button"
              onClick={() => onDelete(s)}
              disabled={busyId === s.id}
              aria-label={`Delete ${s.role} session`}
            >
              <Trash2 size={17} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
