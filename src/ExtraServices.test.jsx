import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import ExtraServices from './pages/ExtraServices.jsx';

let submitted;
beforeEach(() => {
  submitted = null;
  localStorage.setItem('bookeasy.token', 'tok');
  localStorage.setItem('bookeasy.user', JSON.stringify({ id: 1, name: 'Ann', role: 'customer' }));
  vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
    const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
    if (url === '/api/extra-services') return json([
      { id: 2, name: 'Dietitian support', description: 'Nutrition guidance', price: 800 },
    ]);
    if (url === '/api/extra-service-requests' && options.method === 'POST') {
      submitted = JSON.parse(options.body);
      return json({ id: 3, status: 'new' }, 201);
    }
    return json({ error: 'not found' }, 404);
  }));
});
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test('patient requests a standalone add-on without creating an appointment', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><ExtraServices /></AuthProvider></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Extra services' })).toBeTruthy();
  expect(screen.getByText(/separate from doctor appointments/i)).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Request this service' }));
  await user.type(screen.getByLabelText('Details for the admin (optional)'), 'Please call me');
  await user.click(screen.getByRole('button', { name: 'Send request' }));

  await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/admin will contact you/i));
  expect(submitted).toEqual({ extra_service_id: 2, message: 'Please call me' });
  expect(fetch).not.toHaveBeenCalledWith('/api/appointments', expect.anything());
});

test('showcase services are visible but cannot be requested', async () => {
  vi.stubEnv('VITE_SHOWCASE_MODE', 'true');
  render(<MemoryRouter><AuthProvider><ExtraServices /></AuthProvider></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Extra services' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Physical Therapy' })).toBeTruthy();
  const requestButtons = screen.getAllByRole('button', { name: 'Unavailable in showcase' });
  expect(requestButtons).toHaveLength(3);
  expect(requestButtons.every((button) => button.disabled)).toBe(true);
  expect(screen.queryByLabelText('Details for the admin (optional)')).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});
