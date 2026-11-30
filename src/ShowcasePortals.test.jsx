import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import App from './App.jsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test('doctor portal preview shows sample chambers and appointments without actions', async () => {
  vi.stubEnv('VITE_SHOWCASE_MODE', 'true');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();

  render(<MemoryRouter><AuthProvider><App /></AuthProvider></MemoryRouter>);
  const mainNavigation = screen.getByRole('navigation', { name: 'Main' });
  await user.click(within(mainNavigation).getByRole('link', { name: 'Doctor portal preview' }));

  expect(await screen.findByRole('heading', { name: 'Doctor portal preview' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: /Green Life Medical Centre/ })).toBeTruthy();
  expect(screen.getByText(/Profile edits, service changes, and appointment actions are disabled/i)).toBeTruthy();

  await user.click(within(screen.getByRole('navigation', { name: 'Doctor portal sections' }))
    .getByRole('link', { name: 'Appointments' }));
  expect(screen.getByText('Sample patient A')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Mark attended/i })).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('admin portal preview exposes sample sections without management actions', async () => {
  vi.stubEnv('VITE_SHOWCASE_MODE', 'true');
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  const user = userEvent.setup();

  render(<MemoryRouter><AuthProvider><App /></AuthProvider></MemoryRouter>);
  const mainNavigation = screen.getByRole('navigation', { name: 'Main' });
  await user.click(within(mainNavigation).getByRole('link', { name: 'Admin portal preview' }));

  expect(await screen.findByRole('heading', { name: 'Admin portal preview' })).toBeTruthy();
  await user.click(within(screen.getByRole('navigation', { name: 'Admin portal sections' }))
    .getByRole('link', { name: 'Doctor applications' }));
  expect(screen.getByText('Dr. Farhan Karim')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();

  await user.click(within(screen.getByRole('navigation', { name: 'Admin portal sections' }))
    .getByRole('link', { name: 'Service requests' }));
  expect(screen.getByText('Sample patient E')).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});
