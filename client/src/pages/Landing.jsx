import { ArrowRight, AudioLines, BrainCircuit, CheckCircle2, FileText, Mic2, ShieldCheck, Sparkles, Target, TrendingUp, Waves } from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  { icon: BrainCircuit, title: "Technical questions that adapt", text: "No small talk. Your interviewer goes straight to role-specific technical questions and follows up on what you actually said." },
  { icon: AudioLines, title: "Speak, get an accurate transcript", text: "Answer out loud. Your recording is transcribed carefully so the feedback is about what you really said." },
  { icon: FileText, title: "Interview mode or English mode", text: "Use your resume and job description for technical interviews, or practise everyday and HR English topics with no setup." },
  { icon: TrendingUp, title: "Coaching for English and confidence", text: "Get scores for fluency, grammar and clarity, plus cleaner ways to say your own sentences and tips to sound more confident." },
];

export default function Landing() {
  return (
    <main className="marketing-site">
      <header className="marketing-nav">
        <Link to="/" className="marketing-brand"><span className="brand-mark"><Sparkles size={19} /></span> Vivaquo<span>.</span></Link>
        <nav aria-label="Main navigation" className="marketing-links">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#report">Report</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="marketing-actions">
          <Link className="marketing-login" to="/login">Log in</Link>
          <Link className="marketing-nav-cta" to="/register">Get started <ArrowRight size={15} /></Link>
        </div>
      </header>

      <section className="marketing-hero">
        <div className="hero-glow hero-glow-one" /><div className="hero-glow hero-glow-two" />
        <div className="hero-copy">
          <div className="hero-eyebrow"><span className="eyebrow-spark"><Sparkles size={13} /></span> YOUR PERSONAL AI INTERVIEW COACH</div>
          <h1>Make your next interview <em>your best one.</em></h1>
          <p className="hero-description">Practice with an AI interviewer that listens, adapts to your answers, and helps you walk into every interview with confidence.</p>
          <div className="hero-ctas">
            <Link to="/register" className="hero-primary">Start practicing for free <ArrowRight size={17} /></Link>
            <a href="#how-it-works" className="hero-secondary">See how it works</a>
          </div>
          <ul className="hero-points"><li><CheckCircle2 size={15} /> Free during beta</li><li><CheckCircle2 size={15} /> No card needed</li><li><CheckCircle2 size={15} /> Speak or type</li></ul>
        </div>

        <div className="hero-product-wrap" aria-label="Preview of the Vivaquo interview experience">
          <div className="product-orbit orbit-a" /><div className="product-orbit orbit-b" />
          <div className="product-window">
            <div className="product-topbar"><div className="window-dots"><i /><i /><i /></div><span>Vivaquo · EXAMPLE SESSION</span><span className="live-indicator"><b /> PREVIEW</span></div>
            <div className="product-body">
              <div className="product-session-meta"><div><small>INTERVIEWING FOR</small><strong>Frontend Developer</strong></div><span className="product-progress">03 <small>/ 08</small></span></div>
              <div className="product-question-label"><span><Sparkles size={13} /> AI INTERVIEWER</span><span>React · Intermediate</span></div>
              <h3>How would you optimize a React component that re-renders too frequently?</h3>
              <div className="interviewer-card"><div className="interviewer-avatar"><Waves size={21} /></div><div><strong>Your interviewer is speaking</strong><small>Listen carefully, then answer naturally.</small></div><div className="sound-bars"><i /><i /><i /><i /><i /><i /><i /></div></div>
              <div className="answer-card"><div className="answer-card-top"><span><Mic2 size={14} /> YOUR RESPONSE</span><span className="recording-state"><b /> LISTENING</span></div><div className="answer-wave">{Array.from({ length: 42 }, (_, i) => <i key={i} style={{ height: `${8 + ((i * 17 + 13) % 25)}px` }} />)}</div><small>Your answer is captured and ready for evaluation.</small></div>
              <div className="product-bottom"><span><ShieldCheck size={14} /> Practice session</span><span>Question 3 of 8</span></div>
            </div>
          </div>
          <div className="floating-score"><div className="score-icon"><Target size={18} /></div><div><small>YOUR PROGRESS</small><strong>Getting stronger</strong></div><span>↗</span></div>
          <div className="floating-note"><span><CheckCircle2 size={15} /></span> One question at a time</div>
        </div>
      </section>

      <section className="marketing-strip"><span>MADE FOR THE WAY REAL INTERVIEWS WORK</span><div><span><Mic2 size={16} /> Voice-first practice</span><span><BrainCircuit size={16} /> Adaptive questions</span><span><FileText size={16} /> Resume-aware sessions</span></div></section>

      <section className="marketing-section how-section" id="how-it-works">
        <div className="section-heading"><span className="section-eyebrow">SIMPLE BY DESIGN</span><h2>From preparation to <em>confidence.</em></h2><p>A focused practice flow that feels more like a real interview and less like a quiz.</p></div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-number">01</span><div className="step-icon"><FileText size={22} /></div><h3>Share your context</h3><p>Upload your resume and add the job description. Vivaquo uses both to personalize your session.</p></article>
          <article className="step-card"><span className="step-number">02</span><div className="step-icon"><AudioLines size={22} /></div><h3>Practice out loud</h3><p>Meet your AI interviewer. Hear one question, answer it, and let the conversation move naturally.</p></article>
          <article className="step-card"><span className="step-number">03</span><div className="step-icon"><TrendingUp size={22} /></div><h3>Learn from the review</h3><p>Finish the interview to see your performance, strengths, and clear next steps for improvement.</p></article>
        </div>
      </section>

      <section className="marketing-section feature-section" id="features">
        <div className="feature-intro"><span className="section-eyebrow">A BETTER WAY TO PREPARE</span><h2>Not just questions.<br /><em>A conversation.</em></h2><p>Good interview preparation should respond to you. Vivaquo keeps the experience focused, personal, and practical.</p><Link to="/register" className="text-link">Try Vivaquo free <ArrowRight size={16} /></Link></div>
        <div className="feature-grid">{features.map(({ icon: Icon, title, text }) => <article className="feature-card" key={title}><div className="feature-icon"><Icon size={20} /></div><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section>

      <section className="marketing-section report-section" id="report">
        <div className="section-heading"><span className="section-eyebrow">YOUR REPORT</span><h2>Know what to <em>fix next.</em></h2><p>An illustration of the review you receive after an interview.</p></div>
        <div className="sample-report">
          <div className="sample-score"><small>EXAMPLE SCORE</small><strong>7.2<span>/10</span></strong></div>
          <div><h3>What went well</h3><p>Explained the project clearly and named the tools used.</p></div>
          <div><h3>Work on next</h3><p>Add a measurable result and describe your own part first.</p></div>
          <div><h3>English and delivery</h3><p>Fluency, grammar and clarity scores, filler words and speaking pace.</p></div>
        </div>
      </section>

      <section className="marketing-cta"><div className="cta-spark"><Sparkles size={23} /></div><span className="section-eyebrow">YOUR NEXT OPPORTUNITY IS WORTH PREPARING FOR</span><h2>Show up ready.<br /><em>And sound like yourself.</em></h2><p>Start a practice session and take the pressure out of your next interview.</p><Link to="/register" className="hero-primary">Create your free account <ArrowRight size={17} /></Link><small>Free beta · No payment required</small></section>

      <section className="marketing-section pricing-section" id="pricing"><div className="section-heading"><span className="section-eyebrow">EARLY ACCESS</span><h2>Start free. <em>Grow from here.</em></h2><p>Vivaquo is opening with a free beta so candidates can practice and help shape what comes next.</p></div><div className="pricing-card"><div><span className="pricing-badge">FREE BETA</span><h3>Vivaquo Starter</h3><p>Everything you need to begin building interview confidence.</p><div className="pricing-amount">₹0 <small>/ during beta</small></div></div><ul><li><CheckCircle2 size={15} /> Resume and job-description based sessions</li><li><CheckCircle2 size={15} /> Adaptive one-question-at-a-time interviews</li><li><CheckCircle2 size={15} /> Voice and typed answers</li><li><CheckCircle2 size={15} /> Final interview feedback</li></ul><Link to="/register" className="hero-primary">Join the free beta <ArrowRight size={16} /></Link><small>Daily usage limits apply during the beta.</small></div><p className="pricing-later">A paid plan with higher limits may come later. Nothing is charged without your agreement.</p></section>

      <section className="marketing-section faq-section" id="faq"><div className="section-heading"><span className="section-eyebrow">GOOD TO KNOW</span><h2>Frequently asked <em>questions.</em></h2></div><div className="faq-list"><details><summary>Do I need to upload my resume for every question?</summary><p>No. Add your resume and job description once when you create a session. They remain part of that interview's context.</p></details><details><summary>Does Vivaquo generate all questions before the interview?</summary><p>No. The interviewer presents one question at a time. After you answer, it evaluates your response and decides what to ask next.</p></details><details><summary>Can I type instead of speaking?</summary><p>Yes. You can switch between voice answers and typed answers. Voice support depends on your browser.</p></details><details><summary>Is Vivaquo free?</summary><p>Yes, during the beta, with a daily limit on new interviews. A paid plan may be added later.</p></details><details><summary>Which browser should I use for voice?</summary><p>Use a recent version of Chrome or Edge and allow the microphone. Typing works in other modern browsers.</p></details><details><summary>What happens to my resume and answers?</summary><p>They are stored with your account and sent to an AI service to create questions and feedback. You can delete them. Read the <Link to="/privacy">privacy notice</Link>.</p></details><details><summary>Can I use it during a real interview?</summary><p>No. Vivaquo is built for practice before your interview.</p></details><details><summary>When do I receive feedback?</summary><p>Your detailed feedback is available after you finish the interview, so you can stay focused on the conversation while practicing.</p></details></div></section>

      <footer className="marketing-footer"><Link to="/" className="marketing-brand"><span className="brand-mark"><Sparkles size={18} /></span> Vivaquo<span>.</span></Link><p>Practice with purpose. Interview with confidence.</p><nav className="footer-links"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav><span>© 2026 Vivaquo</span></footer>
    </main>
  );
}
