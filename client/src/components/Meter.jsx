// A labelled 0-10 bar. Colour follows the value so weak areas stand out.
export default function Meter({ label, value }) {
  if (value == null) return null;
  const tone = value >= 7 ? "good" : value >= 5 ? "ok" : "low";
  return (
    <div className="meter">
      <div className="meter-head"><span>{label}</span><strong>{value}/10</strong></div>
      <div className="meter-track" role="img" aria-label={`${label} ${value} out of 10`}>
        <span className={tone} style={{ width: `${Math.max(4, value * 10)}%` }} />
      </div>
    </div>
  );
}
