import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AdminDoctorApplications from './AdminDoctorApplications.jsx';

beforeEach(() => {
  localStorage.setItem('bookeasy.token', 'admin-token');
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (url === '/api/admin/doctor-applications') {
      return {
        ok: true, status: 200, json: async () => [{
          staff_id: 7, name: 'Dr. Sara Khan', title: 'General Physician', email: 'sara@example.com', phone: '',
          status: 'pending', bio: '', qualifications: 'MBBS', experience_years: 8, chambers: [],
          documents: [{ document_type: 'license', original_name: 'license.pdf' }],
        }],
      };
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => 'application/pdf' },
      blob: async () => new Blob(['%PDF-preview'], { type: 'application/pdf' }),
    };
  }));
  const TestURL = class extends URL {};
  TestURL.createObjectURL = vi.fn(() => 'blob:document-preview');
  TestURL.revokeObjectURL = vi.fn();
  vi.stubGlobal('URL', TestURL);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

test('admin can preview a private application PDF in a dialog', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><AdminDoctorApplications /></MemoryRouter>);

  await user.click(await screen.findByRole('button', { name: 'View Medical license' }));
  expect(await screen.findByRole('dialog')).toBeTruthy();
  expect(screen.getByTitle('Medical license').getAttribute('src')).toBe('blob:document-preview');
  expect(fetch).toHaveBeenCalledWith(
    '/api/admin/doctor-applications/7/documents/license',
    { headers: { Authorization: 'Bearer admin-token' } },
  );

  await user.click(screen.getByRole('button', { name: 'Close preview' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:document-preview');
});
