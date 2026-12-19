import { Link } from 'react-router-dom';

export default function EmptyState({ title, message, actionLabel, actionTo }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{message}</p>
      {actionLabel && actionTo && <Link className="btn" to={actionTo}>{actionLabel}</Link>}
    </div>
  );
}
