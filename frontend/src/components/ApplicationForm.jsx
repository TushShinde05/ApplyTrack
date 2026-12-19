import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormField from './FormField';
import { JOB_TYPES, STATUSES } from '../utils/constants';
import { validateApplication, hasErrors } from '../utils/validators';
import { getErrorMessage, toInputDate, todayInput } from '../utils/format';

const EMPTY = {
  companyName: '',
  jobRole: '',
  jobType: '',
  location: '',
  jobDescription: '',
  jobUrl: '',
  salary: '',
  applicationDate: todayInput(),
  status: 'Applied',
  recruiterName: '',
  recruiterEmail: '',
  followUpDate: '',
  notes: '',
};

// Convert an API record into form values (dates -> YYYY-MM-DD, nulls -> '').
const toFormValues = (app) => ({
  ...EMPTY,
  ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, app[k] ?? ''])),
  applicationDate: toInputDate(app.applicationDate),
  followUpDate: toInputDate(app.followUpDate),
});

/**
 * Shared by the Add and Edit pages.
 * `initial` is an existing application (edit) or undefined (add).
 * `onSubmit(values)` must return a promise; the server's validation message is shown on failure.
 */
export default function ApplicationForm({ initial, onSubmit, submitLabel }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(initial ? toFormValues(initial) : EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined })); // clear as the user fixes it
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const found = validateApplication(values);
    setErrors(found);
    if (hasErrors(found)) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ ...values, companyName: values.companyName.trim(), jobRole: values.jobRole.trim() });
    } catch (err) {
      const message = getErrorMessage(err);
      setServerError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const f = (name) => ({ name, value: values[name], onChange: set, error: errors[name] });

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      {serverError && <div className="alert" role="alert">{serverError}</div>}

      <h3 className="form-section">Job details</h3>
      <div className="form-grid">
        <FormField label="Company name" required placeholder="e.g. Google" maxLength={120} {...f('companyName')} />
        <FormField label="Job role" required placeholder="e.g. Software Developer Intern" maxLength={120} {...f('jobRole')} />
        <FormField label="Job type" required as="select" {...f('jobType')}>
          <option value="">Select job type</option>
          {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </FormField>
        <FormField label="Location" placeholder="e.g. Pune / Remote" maxLength={120} {...f('location')} />
        <FormField label="Job posting URL" type="url" placeholder="https://..." {...f('jobUrl')} />
        <FormField label="Salary / package" placeholder="e.g. 6 LPA or 25k/month" maxLength={60} {...f('salary')} />
        <FormField label="Job description" as="textarea" full maxLength={5000} {...f('jobDescription')} />
      </div>

      <h3 className="form-section">Application</h3>
      <div className="form-grid">
        <FormField label="Application date" required type="date" {...f('applicationDate')} />
        <FormField label="Status" required as="select" {...f('status')}>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </FormField>
        <FormField label="Follow-up date" type="date" {...f('followUpDate')} />
      </div>

      <h3 className="form-section">Recruiter</h3>
      <div className="form-grid">
        <FormField label="Recruiter name" maxLength={100} {...f('recruiterName')} />
        <FormField label="Recruiter email" type="email" placeholder="name@company.com" {...f('recruiterEmail')} />
        <FormField label="Notes" as="textarea" full maxLength={5000} placeholder="Referral, preparation notes, anything to remember..." {...f('notes')} />
      </div>

      <div className="btn-row" style={{ marginTop: 24 }}>
        <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving...' : submitLabel}</button>
        <button type="button" className="btn secondary" onClick={() => navigate(-1)} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}
