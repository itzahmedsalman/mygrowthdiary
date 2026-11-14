
export function Loading({ message = "Loading..." }) {
  return (
    <div className="api-loading">
      <div className="loading-spinner"></div>
      <p>{message}</p>
    </div>
  );
}

export function ErrorMessage({ message, onRetry }) {
  return (
    <div className="api-error">
      <p>Warning: {message || "Something went wrong."}</p>

      {onRetry && (
        <button
          onClick={onRetry}
          className="primary-button"
          type="button"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = "No data found",
  message = "Your data will appear here.",
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">No data</span>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}
