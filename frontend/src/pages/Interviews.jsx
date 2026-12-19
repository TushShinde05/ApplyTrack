import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import useFetch from '../hooks/useFetch';
import { applicationApi } from '../services/api';
import { formatDate, formatTime } from '../utils/format';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Flattens every application's interviews + follow-up date into one timeline. */
const buildEvents = (applications) => {
  const events = [];
  applications.forEach((app) => {
    const base = { applicationId: app._id, companyName: app.companyName, jobRole: app.jobRole };
    app.interviews.forEach((iv) => events.push({
      ...base, key: `${app._id}-${iv._id}`, type: 'interview', title: iv.roundName,
      date: iv.interviewDate, time: iv.interviewTime, mode: iv.mode, link: iv.meetingLink,
    }));
    if (app.followUpDate) events.push({ ...base, key: `${app._id}-fu`, type: 'follow-up', title: 'Follow up', date: app.followUpDate });
  });
  return events;
};

export default function Interviews() {
  const { data, loading, error, reload } = useFetch(() => applicationApi.list({ sort: 'newest' }), []);
  const [tab, setTab] = useState('upcoming');

  const { upcoming, past } = useMemo(() => {
    const today = startOfToday();
    const events = buildEvents(data || []);
    return {
      upcoming: events.filter((e) => new Date(e.date) >= today).sort((a, b) => new Date(a.date) - new Date(b.date)),
      past: events.filter((e) => new Date(e.date) < today).sort((a, b) => new Date(b.date) - new Date(a.date)),
    };
  }, [data]);

  const items = tab === 'upcoming' ? upcoming : past;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Interview tracking</h1>
          <p>All interviews and follow-ups across your applications. Open an application to add or edit rounds.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'upcoming'} className={tab === 'upcoming' ? 'active' : ''} onClick={() => setTab('upcoming')}>
          Upcoming ({upcoming.length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'past'} className={tab === 'past' ? 'active' : ''} onClick={() => setTab('past')}>
          Past ({past.length})
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data ? <Loader label="Loading interviews..." /> : !error && (
        <div className="card">
          {items.length === 0 ? (
            <EmptyState
              title={tab === 'upcoming' ? 'Nothing coming up' : 'No past events'}
              message={tab === 'upcoming' ? 'Interviews and follow-ups you add to an application will appear here.' : 'Completed interviews and follow-ups will show up here.'}
              actionLabel={tab === 'upcoming' ? 'Go to applications' : undefined}
              actionTo="/applications"
            />
          ) : (
            <ul className="list">
              {items.map((e) => (
                <li key={e.key}>
                  <div>
                    <Link to={`/applications/${e.applicationId}`} className="primary">{e.companyName}</Link>
                    <span className="secondary">
                      {e.type === 'interview' ? `${e.title} · ${e.mode}` : 'Follow-up'} · {e.jobRole}
                      {e.link && <> · <a href={e.link} target="_blank" rel="noopener noreferrer">Join link</a></>}
                    </span>
                  </div>
                  <span className={`date-pill${e.type === 'follow-up' ? ' followup' : ''}`}>
                    {formatDate(e.date)}{e.time && ` · ${formatTime(e.time)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
