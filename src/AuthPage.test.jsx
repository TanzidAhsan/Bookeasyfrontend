import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import AuthPage from './pages/AuthPage.jsx';

const signedInUser = {
  id: 8,
  name: 'Sam Patient',
  role: 'customer',
};

function renderAuthPage(pathname, state) {
  render(
    <MemoryRouter initialEntries={[{ pathname, state }]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/appointments" element={<h1>My appointments</h1>} />
          <Route path="/" element={<h1>Continue booking</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ token: 'test-token', user: signedInUser }),
  })));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

test('login explains how to continue a saved booking and can reveal the password', async () => {
  const user = userEvent.setup();
  renderAuthPage('/login', { from: '/' });

  expect(screen.getByText(/Your booking choices are saved/)).toBeTruthy();
  const password = screen.getByLabelText('Password');
  await user.type(screen.getByLabelText('Email address'), 'sam@example.com');
  await user.type(password, 'patient-pass');
  await user.click(screen.getByRole('button', { name: 'Show password' }));
  expect(password.type).toBe('text');
  await user.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(password.type).toBe('password');

  await user.click(screen.getByRole('button', { name: 'Log in' }));

  expect(await screen.findByRole('heading', { name: 'Continue booking' })).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({
    body: JSON.stringify({ email: 'sam@example.com', password: 'patient-pass' }),
  }));
});

test('registration explains the password requirement and creates a patient account', async () => {
  const user = userEvent.setup();
  renderAuthPage('/register');

  expect(screen.getByText('Use at least 8 characters.')).toBeTruthy();
  expect(screen.getByText(/Phone number/)).toBeTruthy();
  await user.type(screen.getByLabelText('Full name'), 'Sam Patient');
  await user.type(screen.getByLabelText('Email address'), 'sam@example.com');
  await user.type(screen.getByLabelText('Password'), 'patient-pass');
  await user.click(screen.getByRole('button', { name: 'Create account' }));

  expect(await screen.findByRole('heading', { name: 'My appointments' })).toBeTruthy();
  expect(fetch).toHaveBeenCalledWith('/api/auth/register', expect.objectContaining({
    body: JSON.stringify({
      name: 'Sam Patient',
      email: 'sam@example.com',
      phone: '',
      password: 'patient-pass',
    }),
  }));
});
