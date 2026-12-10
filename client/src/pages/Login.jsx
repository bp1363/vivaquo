import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("password");
  const [step, setStep] = useState("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState("login"); // "login" code or "verify" (unverified account)
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const finishLogin = (data) => {
    login(data.token, data.user);
    navigate("/", { replace: true });
  };

  const submitPassword = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      finishLogin(data);
    } catch (err) {
      if (err.response?.data?.code === "EMAIL_NOT_VERIFIED") {
        setKind("verify");
        setNotice(err.response.data.message);
        setStep("otp");
        setWait(30);
      } else {
        setError(err.response?.data?.message || "Unable to sign in. Please try again.");
      }
    } finally { setLoading(false); }
  };

  const requestCode = async () => {
    setError(""); setNotice(""); setLoading(true);
    try {
      const path = kind === "verify" ? "/auth/resend-verification" : "/auth/login-otp/request";
      await api.post(path, { email });
      setNotice("We sent a new 6-digit code to your email.");
      setStep("otp");
      setWait(30);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the code.");
    } finally { setLoading(false); }
  };

  const verifyCode = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const { data } = await api.post(kind === "verify" ? "/auth/verify-email" : "/auth/login-otp/verify", { email, code });
      finishLogin(data);
    } catch (err) {
      setError(err.response?.data?.message || "The code could not be verified.");
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-layout">
      <section className="auth-left">
        <Link to="/" className="auth-brand"><Sparkles size={23} /><h2>Vivaquo<span>.</span></h2></Link>
        <div className="auth-hero">
          <span className="auth-tag">YOUR AI INTERVIEW PRACTICE PARTNER</span>
          <h1>Make your next interview your <span>best</span> interview.</h1>
          <p>Practice out loud, think clearly, and turn every answer into progress.</p>
        </div>
        <p className="auth-footer">© 2026 Vivaquo. Practice makes progress.</p>
      </section>
      <section className="auth-right">
        <div className="auth-form-wrap">
          <div className="auth-mobile-logo"><Sparkles size={23} /> Vivaquo.</div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>{step === "otp" ? "Check your email" : "Sign in to Vivaquo"}</h2>
          <p className="auth-description">{step === "otp" ? `Enter the 6-digit code sent to ${email}.` : "Continue your interview preparation journey."}</p>

          {step === "credentials" && <>
            <div className="auth-mode-tabs" role="tablist">
              <button type="button" className={mode === "password" ? "active" : ""} onClick={() => {setMode("password");setError("");}}>Password</button>
              <button type="button" className={mode === "otp" ? "active" : ""} onClick={() => {setMode("otp");setError("");}}>Email code</button>
            </div>
            <form onSubmit={mode === "password" ? submitPassword : (e) => {e.preventDefault(); requestCode();}}>
              <label htmlFor="email">Email address</label>
              <input id="email" autoComplete="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {mode === "password" && <>
                <label htmlFor="password">Password</label>
                <input id="password" autoComplete="current-password" type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </>}
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Please wait..." : mode === "password" ? "Sign in" : "Send sign-in code"} <ArrowRight size={17}/></button>
            </form>
          </>}

          {step === "otp" && <form onSubmit={verifyCode}>
            <label htmlFor="otp">6-digit verification code</label>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0,6))} required />
            {notice && <p className="form-success">{notice}</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={loading || code.length !== 6}>{loading ? "Verifying..." : "Verify and sign in"} <ArrowRight size={17}/></button>
            <button className="link-button" type="button" onClick={requestCode} disabled={loading || wait > 0}>{wait > 0 ? `Resend code in ${wait}s` : "Resend code"}</button>
            <button className="link-button" type="button" onClick={() => {setStep("credentials");setCode("");setKind("login");setNotice("");setError("");}}>Change email</button>
          </form>}

          <p className="auth-switch">Don't have an account? <Link to="/register">Create account</Link></p>
          <div className="auth-security"><ShieldCheck size={16}/> Secure email verification</div>
        </div>
      </section>
    </div>
  );
}
