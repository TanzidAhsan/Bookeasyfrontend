import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { ErrorNote } from '../components.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const location = useLocation();
  const isReturningToBooking = location.state?.from === '/';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const user = isRegister ? await register(form) : await login(form.email, form.password);
      const defaultRoute = user.role === 'admin'
        ? '/admin'
        : user.role === 'doctor'
          ? '/doctor'
          : '/appointments';
      navigate(location.state?.from || defaultRoute, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const description = isRegister
    ? 'Create a patient account to book visits and manage your appointments.'
    : isReturningToBooking
      ? 'Your booking choices are saved. Sign in to continue where you left off.'
      : 'Sign in to book a visit or manage your upcoming appointments.';

  return (
    <section className="card auth auth-page">
      <div className="auth-intro">
        <p className="eyebrow">{isRegister ? 'Patient account' : 'Welcome back'}</p>
        <h1>{isRegister ? 'Create your account' : 'Log in to BookEasy'}</h1>
        <p className="muted">{description}</p>
      </div>

      <form className="auth-form" onSubmit={submit} aria-busy={busy}>
        {isRegister && (
          <label className="field" htmlFor="account-name">
            Full name
            <input
              id="account-name"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              autoComplete="name"
              maxLength={100}
              required
            />
          </label>
        )}

        <label className="field" htmlFor="account-email">
          Email address
          <input
            id="account-email"
            type="email"
            value={form.email}
            onChange={(event) => updateField('email', event.target.value)}
            autoComplete="email"
            maxLength={255}
            required
          />
        </label>

        {isRegister && (
          <label className="field" htmlFor="account-phone">
            Phone number <span className="muted">(optional)</span>
            <input
              id="account-phone"
              type="tel"
              value={form.phone}
              onChange={(event) => updateField('phone', event.target.value)}
              autoComplete="tel"
              maxLength={30}
            />
            <small className="muted">A clinic may use this to contact you about your visit.</small>
          </label>
        )}

        <div className="field">
          <label htmlFor="account-password">Password</label>
          <div className="password-input-wrap">
            <input
              id="account-password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength={isRegister ? 8 : undefined}
              maxLength={100}
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((isVisible) => !isVisible)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {isRegister && (
            <small className="muted">Use at least 8 characters.</small>
          )}
        </div>

        <ErrorNote>{error}</ErrorNote>
        <button className="btn block" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>

      <p className="muted switch">
        {isRegister
          ? <>Already have an account? <Link to="/login" state={location.state}>Log in</Link></>
          : <>New to BookEasy? <Link to="/register" state={location.state}>Create a patient account</Link></>}
      </p>
      <p className="auth-doctor-link">
        Are you a doctor? <Link to="/doctor/register">Apply for a doctor account</Link>
      </p>
    </section>
  );
}
