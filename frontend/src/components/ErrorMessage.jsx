export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert" role="alert">
      {message}{' '}
      {onRetry && (
        <button type="button" className="btn sm secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
