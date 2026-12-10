import { useState } from "react";
import api, { errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Account() {
  const { user, logout } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const remove = async (e) => {
    e.preventDefault();
    if (!window.confirm("Permanently delete your account and all sessions?")) return;
    setError("");
    setLoading(true);
    try {
      await api.delete("/auth/me", { data: { password } });
      logout();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h1>Your account</h1>
          <p>
            {user?.name} · {user?.email}
          </p>
        </div>
      </div>
      <form className="panel form" onSubmit={remove}>
        <h2>Delete account</h2>
        <p>This removes your account, resume text, answers and reports. It cannot be undone.</p>
        <label htmlFor="password">Confirm your password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-danger" disabled={loading}>
          {loading ? "Deleting..." : "Delete my account"}
        </button>
      </form>
    </>
  );
}
