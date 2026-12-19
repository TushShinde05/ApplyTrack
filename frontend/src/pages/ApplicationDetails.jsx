import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import InterviewManager from '../components/InterviewManager';
import useFetch from '../hooks/useFetch';
import { applicationApi } from '../services/api';
import { STATUSES } from '../utils/constants';
import { formatDate, getErrorMessage } from '../utils/format';

const Item = ({ label, children, full }) => (
  <div className={full ? 'full' : undefined}>
    <dt>{label}</dt>
    <dd>{children || <span className="muted">-</span>}</dd>
  </div>
);

export default function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => applicationApi.get(id), [id]);
  const [app, setApp] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Keep a local copy so status / interview edits update the page without refetching.
  useEffect(() => { if (data) setApp(data); }, [data]);

  if (loading) return <Loader label="Loading application..." />;
  if (error) return (
    <>
      <ErrorMessage message={error} onRetry={reload} />
      <Link to="/applications" className="btn secondary">Back to applications</Link>
    </>
  );
  if (!app) return null;

  const changeStatus = async (e) => {
    try {
      setApp(await applicationApi.updateStatus(id, e.target.value));
      toast.success('Status updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await applicationApi.remove(id);
      toast.success('Application deleted');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <p style={{ margin: 0 }}><Link to="/applications">&larr; All applications</Link></p>
          <h1>{app.companyName}</h1>
          <p>{app.jobRole} · {app.jobType}{app.location && ` · ${app.location}`}</p>
        </div>
        <div className="btn-row">
          <Link className="btn secondary" to={`/applications/${id}/edit`}>Edit</Link>
          <button type="button" className="btn danger" onClick={() => setConfirmOpen(true)}>Delete</button>
        </div>
      </div>

      <div className="grid grid-2">
        <section className="card">
          <div className="card-head">
            <h2>Overview</h2>
            <StatusBadge status={app.status} />
          </div>
          <dl className="detail-grid" style={{ margin: 0 }}>
            <Item label="Applied on">{formatDate(app.applicationDate)}</Item>
            <Item label="Update status">
              <select className="status-select" value={app.status} onChange={changeStatus} aria-label="Update status">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Item>
            <Item label="Salary / package">{app.salary}</Item>
            <Item label="Follow-up date">{app.followUpDate && formatDate(app.followUpDate)}</Item>
            <Item label="Job posting" full>
              {app.jobUrl && <a href={app.jobUrl} target="_blank" rel="noopener noreferrer">{app.jobUrl}</a>}
            </Item>
            <Item label="Job description" full>{app.jobDescription && <span className="pre">{app.jobDescription}</span>}</Item>
          </dl>
        </section>

        <div className="grid">
          <section className="card">
            <div className="card-head"><h2>Recruiter</h2></div>
            <dl className="detail-grid" style={{ margin: 0 }}>
              <Item label="Name">{app.recruiterName}</Item>
              <Item label="Email">{app.recruiterEmail && <a href={`mailto:${app.recruiterEmail}`}>{app.recruiterEmail}</a>}</Item>
            </dl>
          </section>
          <section className="card">
            <div className="card-head"><h2>Notes</h2></div>
            {app.notes ? <p className="pre" style={{ margin: 0 }}>{app.notes}</p> : <p className="muted" style={{ margin: 0 }}>No notes yet.</p>}
          </section>
        </div>

        <section className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-head"><h2>Interviews &amp; follow-up</h2></div>
          <InterviewManager application={app} onChange={setApp} />
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this application?"
        message={`${app.companyName} - ${app.jobRole} will be permanently deleted, including its interviews. This cannot be undone.`}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
