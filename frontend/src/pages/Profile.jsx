import { useState } from 'react';
import toast from 'react-hot-toast';
import FormField from '../components/FormField';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { formatDate, getErrorMessage } from '../utils/format';
import { isValidEmail } from '../utils/validators';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const [values, setValues] = useState({ name: user.name, email: user.email, currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const set = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');

    const found = {};
    if (!values.name.trim()) found.name = 'Name is required';
    if (!isValidEmail(values.email)) found.email = 'A valid email is required';
    if (values.newPassword && values.newPassword.length < 6) found.newPassword = 'New password must be at least 6 characters';
    if (values.newPassword && !values.currentPassword) found.currentPassword = 'Enter your current password to set a new one';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const payload = { name: values.name.trim(), email: values.email.trim() };
      if (values.newPassword) Object.assign(payload, { currentPassword: values.currentPassword, newPassword: values.newPassword });
      setUser(await authApi.updateMe(payload));
      setValues((v) => ({ ...v, currentPassword: '', newPassword: '' }));
      toast.success('Profile updated');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    if (!deletePassword) { setDeleteError('Enter your password to confirm'); return; }
    setDeleting(true);
    setDeleteError('');
    try {
      await authApi.deleteMe(deletePassword);
      toast.success('Your account was deleted');
      logout();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p>Member since {formatDate(user.createdAt)}</p>
        </div>
      </div>

      <div className="grid" style={{ maxWidth: 640 }}>
        <form className="card" onSubmit={submit} noValidate>
          {serverError && <div className="alert" role="alert">{serverError}</div>}
          <h3 className="form-section">Account</h3>
          <div className="form-grid">
            <FormField label="Name" name="name" value={values.name} onChange={set} error={errors.name} />
            <FormField label="Email" type="email" name="email" value={values.email} onChange={set} error={errors.email} />
          </div>
          <h3 className="form-section">Change password (optional)</h3>
          <div className="form-grid">
            <FormField label="Current password" type="password" name="currentPassword" autoComplete="current-password" value={values.currentPassword} onChange={set} error={errors.currentPassword} />
            <FormField label="New password" type="password" name="newPassword" autoComplete="new-password" value={values.newPassword} onChange={set} error={errors.newPassword} />
          </div>
          <div className="btn-row" style={{ marginTop: 22 }}>
            <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>
          </div>
        </form>

        <section className="card danger-zone">
          <h2>Delete account</h2>
          <p className="muted">Permanently deletes your account and every application you have saved. This cannot be undone.</p>
          <button type="button" className="btn danger" onClick={() => setDeleteOpen(true)}>Delete my account</button>
        </section>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete your account?"
        message="Enter your password to confirm. All your applications will be deleted too."
        confirmLabel="Delete account"
        busy={deleting}
        onConfirm={deleteAccount}
        onCancel={() => { setDeleteOpen(false); setDeletePassword(''); setDeleteError(''); }}
      >
        <FormField label="Password" type="password" name="deletePassword" autoComplete="current-password"
          value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} error={deleteError} />
      </ConfirmDialog>
    </>
  );
}
