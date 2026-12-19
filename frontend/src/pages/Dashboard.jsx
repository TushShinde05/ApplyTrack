import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../services/api';
import { formatDate, formatTime } from '../utils/format';
import { STATUS_COLORS } from '../utils/constants';

// Recharts is large, so the chart is loaded on demand (keeps the initial bundle small).
const StatusChart = lazy(() => import('../components/StatusChart'));

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useFetch(() => dashboardApi.stats(), []);
  const upcoming = useFetch(() => dashboardApi.upcoming(), []);

  const reload = () => { stats.reload(); upcoming.reload(); };

  if (stats.loading && !stats.data) return <Loader label="Loading your dashboard..." />;
  if (stats.error) return <ErrorMessage message={stats.error} onRetry={reload} />;

  const d = stats.data;
  const cards = [
    { label: 'Total applications', value: d.total, color: '#4f46e5' },
    { label: 'In progress', value: d.inProgress, color: STATUS_COLORS.Applied },
    { label: 'Interviews', value: d.interviews, color: STATUS_COLORS.Interview },
    { label: 'Offers', value: d.offers, color: STATUS_COLORS.Selected },
    { label: 'Rejections', value: d.rejections, color: STATUS_COLORS.Rejected },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hi, {user?.name?.split(' ')[0]} 👋</h1>
          <p>Here is where your job search stands today.</p>
        </div>
        <Link className="btn" to="/applications/new">+ Add application</Link>
      </div>

      <div className="grid grid-stats" style={{ marginBottom: 18 }}>
        {cards.map((c) => (
          <div key={c.label} className="card stat accent" style={{ '--accent': c.color }}>
            <span>{c.label}</span>
            <strong>{c.value}</strong>
          </div>
        ))}
      </div>

      {d.total === 0 ? (
        <div className="card">
          <EmptyState
            title="No applications yet"
            message="Add your first application and your dashboard will fill up automatically."
            actionLabel="Add your first application"
            actionTo="/applications/new"
          />
        </div>
      ) : (
        <div className="grid grid-2">
          <section className="card">
            <div className="card-head"><h2>Status breakdown</h2></div>
            <Suspense fallback={<Loader label="Loading chart..." />}>
              <StatusChart distribution={d.distribution} />
            </Suspense>
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Upcoming interviews &amp; follow-ups</h2>
              <Link to="/interviews" className="btn ghost sm">See all</Link>
            </div>
            {upcoming.loading ? <Loader label="Loading..." /> : upcoming.error ? (
              <ErrorMessage message={upcoming.error} onRetry={upcoming.reload} />
            ) : upcoming.data.length === 0 ? (
              <p className="muted">Nothing scheduled. Add an interview or follow-up date to an application.</p>
            ) : (
              <ul className="list">
                {upcoming.data.slice(0, 6).map((item, i) => (
                  <li key={`${item.applicationId}-${item.type}-${i}`}>
                    <div>
                      <Link to={`/applications/${item.applicationId}`} className="primary">{item.companyName}</Link>
                      <span className="secondary">{item.type === 'interview' ? item.title : 'Follow-up'} · {item.jobRole}</span>
                    </div>
                    <span className={`date-pill${item.type === 'follow-up' ? ' followup' : ''}`}>
                      {formatDate(item.date)}{item.time && ` · ${formatTime(item.time)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="card-head">
              <h2>Recently added</h2>
              <Link to="/applications" className="btn ghost sm">View all</Link>
            </div>
            <ul className="list">
              {d.recent.map((app) => (
                <li key={app._id}>
                  <div>
                    <Link to={`/applications/${app._id}`} className="primary">{app.companyName}</Link>
                    <span className="secondary">{app.jobRole} · {formatDate(app.applicationDate)}</span>
                  </div>
                  <StatusBadge status={app.status} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
