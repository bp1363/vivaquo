export function Loading({ text = "Loading..." }) {
  return (
    <div className="panel center" role="status">
      <span className="spinner" />
      <p>{text}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="panel center" role="alert">
      <p className="form-error">{message}</p>
      {onRetry && (
        <button className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
