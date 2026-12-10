import { ClipboardList, Target, Trophy, MessageSquare, PlusCircle, Code2, Mic, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import SessionList from "../components/SessionList";
import { Loading, ErrorState } from "../components/Status";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";

const score = (value) => (value === null ? "-" : `${value}/10`);

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi("/sessions/stats");

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Welcome, {user?.name}</h1>
          <p>Practice interviews and track your progress.</p>
        </div>
        <Link className="btn btn-primary" to="/new-session">
          <PlusCircle size={17} /> New Interview
        </Link>
      </div>

      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="stats-grid">
            <StatCard title="Sessions" value={data.totalSessions} subtitle={`${data.completedSessions} completed`} icon={ClipboardList} color="purple" />
            <StatCard title="Average score" value={score(data.averageScore)} subtitle="Completed sessions" icon={Target} color="green" />
            <StatCard title="Best score" value={score(data.bestScore)} subtitle="Completed sessions" icon={Trophy} color="orange" />
            <StatCard title="Questions" value={data.questionsAnswered} subtitle="Questions answered" icon={MessageSquare} color="blue" />
          </div>

          <h2 className="section-title">Recent sessions</h2>
          {data.recent.length ? (
            <SessionList sessions={data.recent} />
          ) : (
            <div className="panel empty-start">
              <h3>Start your first practice interview</h3>
              <p>Each session builds three things at once:</p>
              <div className="skill-trio">
                <div><Code2 size={20} /><strong>Technical skills</strong><span>Role-specific questions with scored feedback.</span></div>
                <div><Mic size={20} /><strong>English fluency</strong><span>Fluency, grammar and clearer phrasing for your own sentences.</span></div>
                <div><ShieldCheck size={20} /><strong>Confidence</strong><span>Pace and filler-word tracking so you sound steady.</span></div>
              </div>
              <Link className="btn btn-primary" to="/new-session"><PlusCircle size={17} /> Begin an interview</Link>
            </div>
          )}
        </>
      )}
    </>
  );
}
