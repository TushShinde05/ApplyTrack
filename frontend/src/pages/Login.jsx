import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import FormField from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { validateLogin, hasErrors } from '../utils/validators';
import { getErrorMessage } from '../utils/format';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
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
    const found = validateLogin(values);
    setErrors(found);
    if (hasErrors(found)) return;

    setBusy(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      toast.success('Welcome back!');
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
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
        <h1>Log in</h1>
        <p className="sub">Pick up where your job search left off.</p>
        {serverError && <div className="alert" role="alert">{serverError}</div>}
        <form onSubmit={submit} noValidate>
          <FormField label="Email" type="email" name="email" autoComplete="email" value={values.email} onChange={set} error={errors.email} />
          <FormField label="Password" type="password" name="password" autoComplete="current-password" value={values.password} onChange={set} error={errors.password} />
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        </form>
        <p className="auth-foot">New here? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}
