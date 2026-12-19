import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormField from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { validateRegister, hasErrors } from '../utils/validators';
import { getErrorMessage } from '../utils/format';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validateRegister(values);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      toast.success('Account created. Welcome to ApplyTrack!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="brand"><span className="brand-mark">✓</span> ApplyTrack</div>
        <h1>Create your account</h1>
        <p className="sub">Track every application in one place.</p>
        {serverError && <div className="alert" role="alert">{serverError}</div>}
        <form onSubmit={submit} noValidate>
          <FormField label="Name" name="name" autoComplete="name" value={values.name} onChange={set} error={errors.name} />
          <FormField label="Email" type="email" name="email" autoComplete="email" value={values.email} onChange={set} error={errors.email} />
          <FormField label="Password" type="password" name="password" autoComplete="new-password" placeholder="At least 6 characters" value={values.password} onChange={set} error={errors.password} />
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="auth-foot">Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}
