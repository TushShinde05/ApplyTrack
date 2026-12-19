import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import FormField from '../components/FormField';
import { ApplicationCards, ApplicationTable } from '../components/ApplicationList';
import useDebounce from '../hooks/useDebounce';
import useFetch from '../hooks/useFetch';
import { applicationApi } from '../services/api';
import { JOB_TYPES, SORT_OPTIONS, STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/format';

const DEFAULT_FILTERS = { search: '', status: '', jobType: '', dateFrom: '', dateTo: '', sort: 'newest' };

export default function Applications() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [view, setView] = useState(() => localStorage.getItem('applytrack_view') || 'table');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce the search box so we do not call the API on every keystroke.
  const search = useDebounce(filters.search, 400);
  const { dateFrom, dateTo, status, jobType, sort } = filters;
  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const { data, loading, error, reload } = useFetch(() => {
    if (invalidRange) return Promise.resolve([]);
    return applicationApi.list({ search, status, jobType, dateFrom, dateTo, sort });
  }, [search, status, jobType, dateFrom, dateTo, sort, invalidRange]);

  const set = (e) => setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
  const hasFilters = Object.entries(filters).some(([k, v]) => v !== DEFAULT_FILTERS[k]);
  const changeView = (v) => { setView(v); localStorage.setItem('applytrack_view', v); };

  const handleStatusChange = async (app, newStatus) => {
    try {
      await applicationApi.updateStatus(app._id, newStatus);
      toast.success(`${app.companyName}: ${newStatus}`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await applicationApi.remove(toDelete._id);
      toast.success('Application deleted');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const applications = data || [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Applications</h1>
          <p>Search, filter and manage every application.</p>
        </div>
        <div className="btn-row">
          <div className="view-toggle" role="group" aria-label="Layout">
            <button type="button" className={view === 'table' ? 'active' : ''} onClick={() => changeView('table')}>Table</button>
            <button type="button" className={view === 'cards' ? 'active' : ''} onClick={() => changeView('cards')}>Cards</button>
          </div>
          <Link className="btn" to="/applications/new">+ Add application</Link>
        </div>
      </div>

      <div className="card filters" role="search">
        <FormField label="Search" name="search" type="search" placeholder="Company or role" value={filters.search} onChange={set} />
        <FormField label="Status" as="select" name="status" value={filters.status} onChange={set}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </FormField>
        <FormField label="Job type" as="select" name="jobType" value={filters.jobType} onChange={set}>
          <option value="">All types</option>
          {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </FormField>
        <FormField label="Applied from" type="date" name="dateFrom" value={filters.dateFrom} onChange={set} />
        <FormField label="Applied to" type="date" name="dateTo" value={filters.dateTo} onChange={set}
          error={invalidRange ? '"To" is before "From"' : undefined} />
        <FormField label="Sort by" as="select" name="sort" value={filters.sort} onChange={set}>
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </FormField>
      </div>
      {hasFilters && (
        <p style={{ marginTop: -6 }}>
          <button type="button" className="btn ghost sm" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear all filters</button>
        </p>
      )}

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data ? <Loader label="Loading applications..." /> : !error && (
        applications.length === 0 ? (
          <div className="card">
            {hasFilters ? (
              <EmptyState title="No matching applications" message="Try changing or clearing your filters." />
            ) : (
              <EmptyState title="No applications yet" message="Start tracking your job search by adding your first application."
                actionLabel="Add application" actionTo="/applications/new" />
            )}
          </div>
        ) : (
          <>
            <p className="muted" aria-live="polite">{applications.length} application{applications.length === 1 ? '' : 's'}</p>
            {view === 'table'
              ? <ApplicationTable applications={applications} onStatusChange={handleStatusChange} onDelete={setToDelete} />
              : <ApplicationCards applications={applications} onStatusChange={handleStatusChange} onDelete={setToDelete} />}
          </>
        )
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this application?"
        message={toDelete ? `${toDelete.companyName} - ${toDelete.jobRole} will be permanently deleted. This cannot be undone.` : ''}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
