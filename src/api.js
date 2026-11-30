import { isShowcaseMode, SHOWCASE_READ_ONLY_MESSAGE } from './showcase.js';
import { demoExtraServices, demoServices, demoSpecialties, demoStaff, getDemoInfo } from './showcaseData.js';

const TOKEN_KEY = 'bookeasy.token';

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function fetchResponse(url, options) {
  try {
    return await fetch(url, options);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        'Unable to connect to BookEasy. Check your connection and try again.',
        { cause: error },
      );
    }
    throw error;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get();
  const isFormData = body instanceof FormData;
  const res = await fetchResponse(`/api${path}`, {
    method,
    headers: { ...(!isFormData && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    const fallbackError = res.status >= 500
      ? 'BookEasy is temporarily unavailable. Please try again shortly.'
      : 'Something went wrong. Please try again';
    throw new Error(data?.error || fallbackError);
  }
  return data;
}

function liveRequest(path, options) {
  if (isShowcaseMode()) return Promise.reject(new Error(SHOWCASE_READ_ONLY_MESSAGE));
  return request(path, options);
}

async function documentPreview(path) {
  const token = tokenStore.get();
  const res = await fetchResponse(`/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON response */ }
    if (res.status === 401 && token) onUnauthorized();
    throw new Error(data?.error || 'Unable to preview document');
  }
  const blob = await res.blob();
  const contentType = blob.type.split(';')[0].trim().toLowerCase();
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(contentType)) {
    throw new Error('This document type cannot be previewed');
  }
  return { url: URL.createObjectURL(blob), contentType };
}

const qs = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  return q.toString() ? `?${q}` : '';
};

export const api = {
  info: () => (isShowcaseMode() ? Promise.resolve(getDemoInfo()) : request('/info')),
  specialties: () => (isShowcaseMode() ? Promise.resolve(demoSpecialties) : request('/specialties')),
  services: () => (isShowcaseMode() ? Promise.resolve(demoServices) : request('/services')),
  extraServices: () => (isShowcaseMode() ? Promise.resolve(demoExtraServices) : request('/extra-services')),
  requestExtraService: (body) => liveRequest('/extra-service-requests', { method: 'POST', body }),
  staff: () => (isShowcaseMode() ? Promise.resolve(demoStaff) : request('/staff')),
  register: (body) => liveRequest('/auth/register', { method: 'POST', body }),
  registerDoctor: (body) => liveRequest('/auth/register-doctor', { method: 'POST', body }),
  login: (body) => liveRequest('/auth/login', { method: 'POST', body }),
  myAppointments: () => liveRequest('/appointments'),
  book: (body) => liveRequest('/appointments', { method: 'POST', body }),
  cancel: (id) => liveRequest(`/appointments/${id}/cancel`, { method: 'PATCH' }),
  admin: {
    stats: () => liveRequest('/admin/stats'),
    commission: () => liveRequest('/admin/settings/commission'),
    saveCommission: (commission_per_completed) => liveRequest('/admin/settings/commission', { method: 'PUT', body: { commission_per_completed } }),
    appointments: (p) => liveRequest(`/admin/appointments${qs(p)}`),
    setStatus: (id, status) => liveRequest(`/admin/appointments/${id}`, { method: 'PATCH', body: { status } }),
    services: () => liveRequest('/admin/services'),
    saveService: (id, body) => (id
      ? liveRequest(`/admin/services/${id}`, { method: 'PUT', body })
      : liveRequest('/admin/services', { method: 'POST', body })),
    extraServices: () => liveRequest('/admin/extra-services'),
    saveExtraService: (id, body) => (id
      ? liveRequest(`/admin/extra-services/${id}`, { method: 'PUT', body })
      : liveRequest('/admin/extra-services', { method: 'POST', body })),
    deleteExtraService: (id) => liveRequest(`/admin/extra-services/${id}`, { method: 'DELETE' }),
    extraServiceRequests: () => liveRequest('/admin/extra-service-requests'),
    setExtraServiceRequestStatus: (id, status) => liveRequest(`/admin/extra-service-requests/${id}`, { method: 'PATCH', body: { status } }),
    doctorApplications: () => liveRequest('/admin/doctor-applications'),
    setDoctorApplicationStatus: (id, status) => liveRequest(`/admin/doctor-applications/${id}/status`, { method: 'PATCH', body: { status } }),
    previewDoctorDocument: (id, type) => (isShowcaseMode()
      ? Promise.reject(new Error(SHOWCASE_READ_ONLY_MESSAGE))
      : documentPreview(`/admin/doctor-applications/${id}/documents/${type}`)),
  },
  doctor: {
    profile: () => liveRequest('/doctor/profile'),
    saveProfile: (body) => liveRequest('/doctor/profile', { method: 'PUT', body }),
    services: () => liveRequest('/doctor/services'),
    saveService: (id, body) => (id
      ? liveRequest(`/doctor/services/${id}`, { method: 'PUT', body })
      : liveRequest('/doctor/services', { method: 'POST', body })),
    deleteService: (id) => liveRequest(`/doctor/services/${id}`, { method: 'DELETE' }),
    appointments: (page = 1) => liveRequest(`/doctor/appointments${qs({ page })}`),
    complete: (id) => liveRequest(`/doctor/appointments/${id}/complete`, { method: 'PATCH' }),
  },
};
