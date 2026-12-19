import { useState } from 'react';
import toast from 'react-hot-toast';
import FormField from './FormField';
import ConfirmDialog from './ConfirmDialog';
import { INTERVIEW_MODES } from '../utils/constants';
import { validateInterview, hasErrors, isValidDate } from '../utils/validators';
import { formatDate, formatTime, getErrorMessage, toInputDate } from '../utils/format';
import { applicationApi } from '../services/api';

const EMPTY_ROUND = { roundName: '', interviewDate: '', interviewTime: '', mode: 'Online', meetingLink: '', notes: '' };

const isPast = (iso) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(iso) < today;
};

// API record -> payload the PUT endpoint accepts (strip _id so the server assigns its own).
const toPayload = (rounds) => rounds.map(({ _id, ...rest }) => ({ ...rest, interviewDate: toInputDate(rest.interviewDate) }));

/**
 * Lets the user add / edit / delete interview rounds and set the follow-up date for one application.
 * `application` is the full record; `onChange(updatedApplication)` is called after each successful save.
 */
export default function InterviewManager({ application, onChange }) {
  const [editing, setEditing] = useState(null); // null | 'new' | index
  const [form, setForm] = useState(EMPTY_ROUND);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState(null);
  const [followUp, setFollowUp] = useState(toInputDate(application.followUpDate));
  const [followUpError, setFollowUpError] = useState('');

  const rounds = [...application.interviews].sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate));

  const save = async (payload, successMessage) => {
    setSaving(true);
    try {
      const updated = await applicationApi.update(application._id, payload);
      onChange(updated);
      toast.success(successMessage);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const startNew = () => { setForm(EMPTY_ROUND); setErrors({}); setEditing('new'); };
  const startEdit = (index) => {
    const r = rounds[index];
    setForm({ ...EMPTY_ROUND, ...r, interviewDate: toInputDate(r.interviewDate) });
    setErrors({});
    setEditing(index);
  };

  const set = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const submitRound = async (e) => {
    e.preventDefault();
    const found = validateInterview(form);
    setErrors(found);
    if (hasErrors(found)) return;

    const next = toPayload(rounds);
    const entry = { ...form, roundName: form.roundName.trim() };
    delete entry._id;
    if (editing === 'new') next.push(entry);
    else next[editing] = entry;

    if (await save({ interviews: next }, editing === 'new' ? 'Interview added' : 'Interview updated')) setEditing(null);
  };

  const confirmDelete = async () => {
    const next = toPayload(rounds).filter((_, i) => i !== deleteIndex);
    if (await save({ interviews: next }, 'Interview removed')) setDeleteIndex(null);
  };

  const saveFollowUp = async () => {
    if (followUp && !isValidDate(followUp)) {
      setFollowUpError('Enter a valid date');
      return;
    }
    setFollowUpError('');
    await save({ followUpDate: followUp || '' }, followUp ? 'Follow-up date saved' : 'Follow-up date cleared');
  };

  const f = (name) => ({ name, value: form[name], onChange: set, error: errors[name] });

  return (
    <div>
      {rounds.length === 0 && editing === null && <p className="muted">No interviews recorded yet.</p>}

      {rounds.map((r, i) => (
        <div key={r._id || i} className={`interview-item${isPast(r.interviewDate) ? ' past' : ''}`}>
          <div>
            <strong>{r.roundName}</strong>{' '}
            <span className="muted">· {r.mode}</span>
            <div>{formatDate(r.interviewDate)}{r.interviewTime && ` at ${formatTime(r.interviewTime)}`}</div>
            {r.meetingLink && <div><a href={r.meetingLink} target="_blank" rel="noopener noreferrer">Meeting link</a></div>}
            {r.notes && <div className="muted pre">{r.notes}</div>}
          </div>
          <div className="actions" style={{ alignItems: 'flex-start' }}>
            <button type="button" className="btn secondary sm" onClick={() => startEdit(i)} disabled={saving}>Edit</button>
            <button type="button" className="btn ghost sm" onClick={() => setDeleteIndex(i)} disabled={saving}>Delete</button>
          </div>
        </div>
      ))}

      {editing === null ? (
        <button type="button" className="btn secondary" style={{ marginTop: 14 }} onClick={startNew}>+ Add interview round</button>
      ) : (
        <form className="inline-form" onSubmit={submitRound} noValidate>
          <div className="form-grid">
            <FormField label="Round name" required placeholder="e.g. Technical Round 1" maxLength={100} {...f('roundName')} />
            <FormField label="Mode" as="select" {...f('mode')}>
              {INTERVIEW_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </FormField>
            <FormField label="Date" required type="date" {...f('interviewDate')} />
            <FormField label="Time" type="time" {...f('interviewTime')} />
            <FormField label="Meeting link" type="url" placeholder="https://meet.google.com/..." full {...f('meetingLink')} />
            <FormField label="Notes" as="textarea" full maxLength={2000} {...f('notes')} />
          </div>
          <div className="btn-row" style={{ marginTop: 16 }}>
            <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving...' : editing === 'new' ? 'Add round' : 'Save changes'}</button>
            <button type="button" className="btn secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
          </div>
        </form>
      )}

      <h3 className="form-section" style={{ marginTop: 28 }}>Follow-up</h3>
      <div className="btn-row" style={{ alignItems: 'flex-end' }}>
        <div style={{ minWidth: 200 }}>
          <FormField label="Follow-up date" type="date" name="followUp" value={followUp} error={followUpError}
            onChange={(e) => setFollowUp(e.target.value)} />
        </div>
        <button type="button" className="btn secondary" onClick={saveFollowUp} disabled={saving}>Save follow-up</button>
      </div>

      <ConfirmDialog
        open={deleteIndex !== null}
        title="Remove this interview?"
        message="This interview round will be removed from the application."
        confirmLabel="Remove"
        busy={saving}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteIndex(null)}
      />
    </div>
  );
}
