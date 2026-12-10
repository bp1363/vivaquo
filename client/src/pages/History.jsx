import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";
import SessionList from "../components/SessionList";
import { Loading, ErrorState } from "../components/Status";
import useApi from "../hooks/useApi";

export default function History() {
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const { data, error, loading, reload } = useApi(`/sessions?page=${page}&limit=10`);

  const remove = async (session) => {
    if (!window.confirm(`Delete the "${session.role}" session? This cannot be undone.`)) return;
    setBusyId(session.id);
    setDeleteError("");
    try {
      await api.delete(`/sessions/${session.id}`);
      if (data.sessions.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">HISTORY</p>
          <h1>My sessions</h1>
          <p>Resume or review your past interviews.</p>
        </div>
      </div>

      {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data &&
        (data.total === 0 ? (
          <div className="panel center">
            <p>No sessions yet.</p>
            <Link className="btn btn-primary" to="/new-session">
              Start an interview
            </Link>
          </div>
        ) : (
          <>
            <SessionList sessions={data.sessions} onDelete={remove} busyId={busyId} />
            {data.pages > 1 && (
              <div className="actions">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </button>
                <span className="muted">
                  Page {data.page} of {data.pages}
                </span>
                <button className="btn btn-secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        ))}
    </>
  );
}
