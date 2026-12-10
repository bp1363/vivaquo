import Meter from "./Meter";

export default function Feedback({ feedback, english }) {
  const c = feedback.communication;
  return (
    <div className="feedback">
      <p className="score">
        {english ? "Overall score" : "Technical score"}: <strong>{feedback.score}/10</strong>
      </p>
      {[
        ["Strengths", feedback.strengths],
        ["Improvements", feedback.improvements],
      ].map(
        ([title, items]) =>
          items.length > 0 && (
            <div key={title}>
              <h4>{title}</h4>
              <ul>
                {items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ),
      )}
      {c && (
        <div className="comm-card">
          <h4>English and delivery</h4>
          <div className="meter-row">
            <Meter label="Fluency" value={c.fluency} />
            <Meter label="Grammar" value={c.grammar} />
            <Meter label="Clarity" value={c.clarity} />
          </div>
          {c.corrections?.length > 0 && (
            <ul className="corrections">
              {c.corrections.map((x, i) => (
                <li key={i}><s>{x.said}</s><span>{x.better}</span></li>
              ))}
            </ul>
          )}
          {c.tip && <p className="tip">💡 {c.tip}</p>}
        </div>
      )}
      <div>
        <h4>Sample answer</h4>
        <p className="prewrap">{feedback.sampleAnswer}</p>
      </div>
    </div>
  );
}
