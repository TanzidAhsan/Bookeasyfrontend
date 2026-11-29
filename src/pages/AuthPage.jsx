import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ErrorNote } from '../components.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = isRegister ? await register(form) : await login(form.email, form.password);
      const defaultRoute = user.role === 'admin' ? '/admin' : user.role === 'doctor' ? '/doctor' : '/appointments';
      navigate(location.state?.from || defaultRoute, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card auth">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <form onSubmit={submit}>
        {isRegister && (
          <label className="field">Name<input value={form.name} onChange={set('name')} autoComplete="name" required /></label>
        )}
        <label className="field">Email<input type="email" value={form.email} onChange={set('email')} autoComplete="email" required /></label>
        {isRegister && (
          <label className="field">Phone (optional)<input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" /></label>
        )}
        <label className="field">
          Password
          <input type="password" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 8 : undefined} required />
          {isRegister && <small className="muted">At least 8 characters</small>}
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
      </form>
      <p className="muted switch">
        {isRegister ? <>Already have an account? <Link to="/login" state={location.state}>Log in</Link></> : <>New here? <Link to="/register" state={location.state}>Create an account</Link></>}
      </p>
      <p className="muted switch">Are you a doctor? <Link to="/doctor/register">Apply for a doctor account</Link></p>
    </section>
  );
}
