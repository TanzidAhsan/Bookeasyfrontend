import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import App from './App.jsx';
import Book from './pages/Book.jsx';

const services = [
  { id: 1, name: 'General Consultation', description: '', price: 500 },
  { id: 2, name: 'Follow-up consultation', description: '', price: 300 },
];
const staff = [{
  id: 7,
  name: 'Dr. Sara Khan',
  title: 'General Physician',
  bio: 'A caring family physician.',
  qualifications: 'MBBS',
  experience_years: 8,
  active: true,
  service_ids: [1, 2],
  chambers: [
    {
      id: 9,
      name: 'Main chamber',
      address: '12 Health Street',
      is_primary: true,
      active: true,
      service_ids: [1],
      hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, start_time: '09:00', end_time: '17:00' })),
    },
    {
      id: 10,
      name: 'North clinic',
      address: '20 North Road',
      is_primary: false,
      active: true,
      service_ids: [2],
      hours: [1, 3, 5].map((weekday) => ({ weekday, start_time: '10:00', end_time: '16:00' })),
    },
  ],
}];
const info = { today: '2026-11-29', minutes: 9 * 60, timezone: 'Asia/Dhaka', windowDays: 60, commissionPerCompleted: 10 };

let booked;
beforeEach(() => {
  info.today = '2026-11-29';
  info.minutes = 9 * 60;
  booked = null;
  localStorage.setItem('bookeasy.token', 'tok');
  localStorage.setItem('bookeasy.user', JSON.stringify({ id: 1, name: 'Ann', role: 'customer' }));
  vi.stubGlobal('fetch', vi.fn(async (url, opts = {}) => {
    const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
    if (url === '/api/services') return json(services);
    if (url === '/api/staff') return json(staff);
    if (url === '/api/specialties') return json(['Cardiologist', 'General Physician']);
    if (url === '/api/info') return json(info);
    if (url === '/api/appointments' && opts.method === 'POST') {
      booked = JSON.parse(opts.body);
      return json({
        id: 1, service_name: 'General Consultation', staff_name: 'Dr. Sara Khan',
        chamber_name: 'Main chamber', chamber_address: '12 Health Street',
        appointment_date: '2026-11-30', serial_number: 4,
        price: 500, platform_fee: 10, total_price: 500,
      }, 201);
    }
    return json({ error: 'not found' }, 404);
  }));
});
afterEach(() => { cleanup(); localStorage.clear(); });

test('a customer can walk through the booking flow', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><Book /></AuthProvider></MemoryRouter>);

  expect(await screen.findByRole('heading', { name: 'Find a doctor' })).toBeTruthy();
  await user.type(await screen.findByRole('searchbox', { name: 'Search doctor categories' }), 'General');
  await user.click(await screen.findByRole('button', { name: /General Physician/ }));
  await user.click(await screen.findByRole('button', { name: /View profile/ }));
  expect(screen.getByRole('dialog')).toBeTruthy();
  expect(screen.getByText('A caring family physician.')).toBeTruthy();
  expect(screen.getByText('MBBS')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Choose Dr. Sara Khan' }));
  await user.click(await screen.findByRole('button', { name: /Main chamber/ }));
  await user.click(within(screen.getByRole('region', { name: /Choose a service at Main chamber/ }))
    .getByRole('button', { name: /General Consultation/ }));
  expect(screen.getByText('Monday: 9:00 AM–5:00 PM')).toBeTruthy();

  // Sunday is a day off, Monday can be picked
  expect((await screen.findByRole('button', { name: /Sun, 29 Nov 2026, closed/ })).disabled).toBe(true);
  await user.click(screen.getByRole('button', { name: /Mon, 30 Nov 2026/ }));

  expect(screen.getByText(/Mon, 30 Nov 2026/)).toBeTruthy();

  await user.click(screen.getByRole('button', { name: 'Book and get serial number' }));
  await waitFor(() => expect(screen.getByText('Your appointment is booked')).toBeTruthy());
  expect(screen.getByText(/payable at the clinic/i)).toBeTruthy();
  expect(screen.getByText('Your queue serial number:')).toBeTruthy();
  expect(screen.getByText('4')).toBeTruthy();
  expect(booked).toMatchObject({ service_id: 1, staff_id: 7, chamber_id: 9, date: '2026-11-30' });
});

test('patients only see services offered at the selected chamber', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><Book /></AuthProvider></MemoryRouter>);
  await user.click(await screen.findByRole('button', { name: /General Physician/ }));
  await user.click(await screen.findByRole('button', { name: /Dr. Sara Khan/ }));
  await user.click(await screen.findByRole('button', { name: /North clinic/ }));

  const serviceOptions = screen.getByRole('region', { name: /Choose a service at North clinic/ });
  expect(within(serviceOptions).getByRole('button', { name: /Follow-up consultation/ })).toBeTruthy();
  expect(within(serviceOptions).queryByRole('button', { name: /General Consultation/ })).toBeNull();
});

test('a visitor who is not logged in is asked to log in before confirming', async () => {
  localStorage.clear();
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><Book /></AuthProvider></MemoryRouter>);
  await user.click(await screen.findByRole('button', { name: /General Physician/ }));
  await user.click(await screen.findByRole('button', { name: /Dr. Sara Khan/ }));
  await user.click(await screen.findByRole('button', { name: /Main chamber/ }));
  await user.click(within(screen.getByRole('region', { name: /Choose a service at Main chamber/ }))
    .getByRole('button', { name: /General Consultation/ }));
  await user.click(await screen.findByRole('button', { name: /Mon, 30 Nov 2026/ }));
  expect(screen.getByRole('button', { name: 'Log in to confirm' }).disabled).toBe(false);
});

test('category search filters the visible choices', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><Book /></AuthProvider></MemoryRouter>);
  await user.type(await screen.findByRole('searchbox', { name: 'Search doctor categories' }), 'cardio');
  expect(screen.getByRole('button', { name: /Cardiologist/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /General Physician/ })).toBeNull();
});

test('choosing a category hides the others and lets the patient change category', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><Book /></AuthProvider></MemoryRouter>);

  await user.click(await screen.findByRole('button', { name: /General Physician/ }));
  expect(screen.queryByRole('searchbox', { name: 'Search doctor categories' })).toBeNull();
  expect(screen.queryByRole('button', { name: /Cardiologist/ })).toBeNull();
  expect(screen.getByRole('button', { name: /Dr. Sara Khan/ })).toBeTruthy();

  await user.click(screen.getByRole('button', { name: 'Change category' }));
  expect(screen.getByRole('searchbox', { name: 'Search doctor categories' })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Cardiologist/ })).toBeTruthy();
});

test('a chamber day is not bookable after its closing time', async () => {
  info.today = '2026-11-30';
  info.minutes = 17 * 60;
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><Book /></AuthProvider></MemoryRouter>);
  await user.click(await screen.findByRole('button', { name: /General Physician/ }));
  await user.click(await screen.findByRole('button', { name: /Dr. Sara Khan/ }));
  await user.click(await screen.findByRole('button', { name: /Main chamber/ }));
  await user.click(within(screen.getByRole('region', { name: /Choose a service at Main chamber/ }))
    .getByRole('button', { name: /General Consultation/ }));
  expect((await screen.findByRole('button', { name: /Mon, 30 Nov 2026/ })).disabled).toBe(true);
});

test('logging out clears a stale booking confirmation', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><App /></AuthProvider></MemoryRouter>);
  await user.click(await screen.findByRole('button', { name: /General Physician/ }));
  await user.click(await screen.findByRole('button', { name: /Dr. Sara Khan/ }));
  await user.click(await screen.findByRole('button', { name: /Main chamber/ }));
  await user.click(within(screen.getByRole('region', { name: /Choose a service at Main chamber/ }))
    .getByRole('button', { name: /General Consultation/ }));
  await user.click(await screen.findByRole('button', { name: /Mon, 30 Nov 2026/ }));
  await user.click(await screen.findByRole('button', { name: 'Book and get serial number' }));
  expect(await screen.findByText('Your appointment is booked')).toBeTruthy();

  await user.click(screen.getByRole('button', { name: 'Log out' }));
  expect(await screen.findByRole('heading', { name: 'Find a doctor' })).toBeTruthy();
  expect(screen.queryByText('Your appointment is booked')).toBeNull();
});
