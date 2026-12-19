import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { STATUSES } from '../utils/constants';
import { formatDate } from '../utils/format';

function StatusSelect({ app, onStatusChange }) {
  return (
    <select
      className="status-select"
      value={app.status}
      aria-label={`Change status for ${app.companyName}`}
      onChange={(e) => onStatusChange(app, e.target.value)}
    >
      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}

function RowActions({ app, onDelete }) {
  return (
    <div className="actions">
      <Link className="btn secondary sm" to={`/applications/${app._id}`}>View</Link>
      <Link className="btn secondary sm" to={`/applications/${app._id}/edit`}>Edit</Link>
      <button type="button" className="btn ghost sm" onClick={() => onDelete(app)} aria-label={`Delete ${app.companyName}`}>Delete</button>
    </div>
  );
}

/** Table layout (default on desktop). */
export function ApplicationTable({ applications, onStatusChange, onDelete }) {
  return (
    <div className="card table-wrap" style={{ padding: 0 }}>
      <table>
        <thead>
          <tr>
            <th>Company</th><th>Role</th><th>Type</th><th>Applied on</th><th>Status</th><th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <tr key={app._id}>
              <td>
                <Link to={`/applications/${app._id}`}><strong>{app.companyName}</strong></Link>
                {app.location && <div className="muted">{app.location}</div>}
              </td>
              <td>{app.jobRole}</td>
              <td>{app.jobType}</td>
              <td>{formatDate(app.applicationDate)}</td>
              <td>
                <StatusBadge status={app.status} />{' '}
                <StatusSelect app={app} onStatusChange={onStatusChange} />
              </td>
              <td><RowActions app={app} onDelete={onDelete} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Card layout (good on mobile). */
export function ApplicationCards({ applications, onStatusChange, onDelete }) {
  return (
    <div className="cards">
      {applications.map((app) => (
        <article key={app._id} className="card app-card">
          <div className="card-head" style={{ marginBottom: 0 }}>
            <div>
              <h3><Link to={`/applications/${app._id}`}>{app.companyName}</Link></h3>
              <div className="muted">{app.jobRole}</div>
            </div>
            <StatusBadge status={app.status} />
          </div>
          <div className="meta">
            <span>{app.jobType}</span>
            {app.location && <span>{app.location}</span>}
            <span>Applied {formatDate(app.applicationDate)}</span>
          </div>
          <div className="foot">
            <StatusSelect app={app} onStatusChange={onStatusChange} />
            <RowActions app={app} onDelete={onDelete} />
          </div>
        </article>
      ))}
    </div>
  );
}
