const pace = (wpm) => (wpm < 100 ? "slow" : wpm > 170 ? "fast" : "comfortable");

export default function Delivery({ delivery }) {
  if (!delivery) return null;
  return (
    <div className="delivery">
      <span className="pill">{delivery.wordsPerMinute} words/min · {pace(delivery.wordsPerMinute)}</span>
      <span className="pill">{delivery.fillers} filler words (approx.)</span>
      <span className="pill">{delivery.seconds}s speaking</span>
    </div>
  );
}
