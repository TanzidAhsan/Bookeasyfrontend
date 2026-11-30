import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './auth.jsx';
import DoctorPortal from './pages/DoctorPortal.jsx';

let appointment;
let completed;
let doctorStatus;
let doctorServices;
let doctorProfile;

beforeEach(() => {
  doctorServices = [];
  appointment = {
    id: 1,
    appointment_date: '2026-11-29',
    serial_number: 1,
    status: 'booked',
    customer_name: 'Patient One',
    customer_email: 'patient@example.com',
    customer_phone: null,
    service_name: 'Consultation',
    staff_name: 'Dr. Sara',
    price: 500,
    platform_fee: 10,
    notes: '',
  };
  completed = false;
  doctorStatus = 'approved';
  doctorProfile = {
    id: 3,
    name: 'Dr. Sara',
    title: 'General Physician',
    bio: 'Experienced doctor',
    qualifications: 'MBBS',
    experience_years: 8,
    practice_address: '',
    service_ids: [],
    services: [],
    chambers: [],
  };
  localStorage.setItem('bookeasy.token', 'doctor-token');
  localStorage.setItem('bookeasy.user', JSON.stringify({ id: 2, name: 'Dr. Sara', role: 'doctor' }));
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
    const json = (body) => ({ ok: true, status: 200, json: async () => body });
    if (url === '/api/doctor/profile' && options.method === 'PUT') {
      doctorProfile = { ...doctorProfile, ...JSON.parse(options.body) };
      return json({ status: doctorStatus, profile: doctorProfile });
    }
    if (url === '/api/doctor/profile') {
      return json({
        status: doctorStatus,
        profile: doctorProfile,
        available_services: [{ id: 1, name: 'Consultation' }],
        specialties: ['General Physician'],
      });
    }
    if (url === '/api/doctor/services' && options.method === 'POST') {
      const service = { ...JSON.parse(options.body), id: 8 };
      doctorServices.push(service);
      return json(service);
    }
    if (url === '/api/doctor/services/8' && options.method === 'DELETE') {
      doctorServices = doctorServices.map((service) => ({ ...service, active: false }));
      return { ok: true, status: 204 };
    }
    if (url === '/api/doctor/services') return json(doctorServices);
    if (url === '/api/doctor/appointments?page=1') {
      return json({
        appointments: [{ ...appointment, status: completed ? 'completed' : 'booked' }],
        total: 1,
        page: 1,
        pageSize: 50,
        upcoming: 0,
        earnedCommission: completed ? 10 : 0,
      });
    }
    if (url === '/api/doctor/appointments/1/complete' && options.method === 'PATCH') {
      completed = true;
      return json({ ...appointment, status: 'completed' });
    }
    return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) };
  }));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

test('doctor can see own appointment and accrue commission when marking it attended', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><DoctorPortal /></AuthProvider></MemoryRouter>);

  expect(await screen.findByText('Patient One')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Mark attended' }));
  await waitFor(() => expect(screen.getByText('Commission accrued')).toBeTruthy());
  expect(screen.getByText(/Commission accrued from attended patients/)).toBeTruthy();
});

test('pending doctor can set up profile while appointment access stays unavailable', async () => {
  doctorStatus = 'pending';
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><DoctorPortal /></AuthProvider></MemoryRouter>);

  expect(await screen.findByText('Application pending approval')).toBeTruthy();
  const addChamber = screen.getByRole('button', { name: 'Add chamber' });
  await user.click(addChamber);
  await user.click(addChamber);
  expect(screen.getAllByLabelText('Chamber name')).toHaveLength(2);
  expect(screen.getByRole('heading', { name: 'Your appointment services' })).toBeTruthy();
  expect(screen.queryByText('Upcoming bookings')).toBeNull();
  expect(fetch).not.toHaveBeenCalledWith('/api/doctor/appointments?page=1', expect.anything());
});

test('doctor can assign different appointment services to different chambers', async () => {
  doctorProfile = {
    ...doctorProfile,
    service_ids: [1, 2],
    services: [
      { id: 1, name: 'Consultation' },
      { id: 2, name: 'Follow-up' },
    ],
    chambers: [{
      id: 5,
      name: 'Main chamber',
      address: '12 Health Street',
      is_primary: true,
      active: true,
      service_ids: [1, 2],
      hours: [],
    }],
  };
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><DoctorPortal /></AuthProvider></MemoryRouter>);

  await user.click(await screen.findByRole('button', { name: 'Add chamber' }));
  await user.type(screen.getAllByLabelText('Address')[1], '20 North Road');
  await user.click(screen.getByRole('checkbox', { name: 'Consultation at Chamber 2' }));
  await user.click(screen.getByRole('button', { name: 'Save profile and availability' }));

  const saveCall = fetch.mock.calls.find(([url, options]) => url === '/api/doctor/profile' && options.method === 'PUT');
  expect(JSON.parse(saveCall[1].body).chambers.map((chamber) => chamber.service_ids)).toEqual([[1, 2], [2]]);
});

test('changing one weekday leaves other chamber hours unchanged', async () => {
  doctorProfile = {
    ...doctorProfile,
    chambers: [{
      id: 5,
      name: 'Main chamber',
      address: '12 Health Street',
      is_primary: true,
      active: true,
      service_ids: [],
      hours: [
        { weekday: 0, start_time: '09:00', end_time: '12:00' },
        { weekday: 1, start_time: '13:00', end_time: '17:00' },
      ],
    }],
  };
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><DoctorPortal /></AuthProvider></MemoryRouter>);

  await user.click(await screen.findByRole('checkbox', { name: 'Monday' }));
  await user.click(screen.getByRole('button', { name: 'Save profile and availability' }));

  const saveCall = fetch.mock.calls.find(([url, options]) => url === '/api/doctor/profile' && options.method === 'PUT');
  expect(JSON.parse(saveCall[1].body).chambers[0].hours).toEqual([
    { weekday: 0, start_time: '09:00', end_time: '12:00' },
  ]);
});

test('doctor can create a priced appointment service in the portal', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AuthProvider><DoctorPortal /></AuthProvider></MemoryRouter>);

  await user.click(await screen.findByRole('button', { name: 'Add appointment service' }));
  await user.type(screen.getByLabelText('Service name'), 'Initial consultation');
  await user.clear(screen.getByLabelText('Price'));
  await user.type(screen.getByLabelText('Price'), '650');
  await user.click(screen.getByRole('button', { name: 'Save appointment service' }));

  expect(await screen.findByText('Initial consultation')).toBeTruthy();
  const createCall = fetch.mock.calls.find(([url, options]) => url === '/api/doctor/services' && options.method === 'POST');
  expect(JSON.parse(createCall[1].body)).toMatchObject({
    name: 'Initial consultation', price: 650, active: true,
  });
});
