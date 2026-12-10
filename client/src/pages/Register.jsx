import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [step, setStep] = useState("details");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const resend = async () => {
    setError(""); setLoading(true);
    try {
      await api.post("/auth/resend-verification", { email: form.email });
      setNotice("We sent a new 6-digit code.");
      setWait(30);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send a new code.");
    } finally { setLoading(false); }
  };

  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const createAccount = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/register", form);
      setNotice(data.message || "A verification code has been sent to your email.");
      setStep("verify");
      setWait(30);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create your account.");
    } finally { setLoading(false); }
  };
  const verify = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/verify-email", { email: form.email, code });
      login(data.token, data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed.");
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-layout">
      <section className="auth-left">
        <Link to="/" className="auth-brand"><Sparkles size={23}/><h2>Vivaquo<span>.</span></h2></Link>
        <div className="auth-hero">
          <span className="auth-tag">START YOUR JOURNEY</span>
          <h1>Your next opportunity starts with <span>preparation.</span></h1>
          <p>Build confidence through realistic interview practice and thoughtful feedback.</p>
        </div>
        <p className="auth-footer">© 2026 Vivaquo. Practice makes progress.</p>
      </section>
      <section className="auth-right">
        <div className="auth-form-wrap">
          <div className="auth-mobile-logo"><Sparkles size={23}/> Vivaquo.</div>
          <span className="eyebrow">{step === "verify" ? "EMAIL VERIFICATION" : "GET STARTED"}</span>
          <h2>{step === "verify" ? "Verify your email" : "Create your account"}</h2>
          <p className="auth-description">{step === "verify" ? `Enter the code we sent to ${form.email}.` : "Create an account to start preparing for your next interview."}</p>
          {step === "details" ? <form onSubmit={createAccount}>
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" autoComplete="name" value={form.name} onChange={change} placeholder="Your full name" minLength={2} required/>
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} placeholder="you@example.com" required/>
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={change} placeholder="At least 8 characters" minLength={8} required/>
            <p className="auth-description">By continuing, you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy notice</Link>.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="auth-submit" disabled={loading}>{loading ? "Sending verification..." : "Create account"} <ArrowRight size={17}/></button>
          </form> : <form onSubmit={verify}>
            <label htmlFor="otp">6-digit email code</label>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0,6))} required/>
            {notice && <p className="form-success">{notice}</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="auth-submit" disabled={loading || code.length !== 6}>{loading ? "Verifying..." : "Verify email and continue"} <ArrowRight size={17}/></button>
            <button className="link-button" type="button" onClick={resend} disabled={loading || wait > 0}>{wait > 0 ? `Resend code in ${wait}s` : "Resend verification code"}</button>
          </form>}
          <p className="auth-switch">{step === "verify" ? "Wrong email?" : "Already have an account?"} {step === "verify" ? <button type="button" className="link-button inline" onClick={() => { setStep("details"); setCode(""); setError(""); }}>Start again</button> : <Link to="/login">Sign in</Link>}</p>
          <div className="auth-security"><ShieldCheck size={16}/> Your password is securely hashed</div>
        </div>
      </section>
    </div>
  );
}
