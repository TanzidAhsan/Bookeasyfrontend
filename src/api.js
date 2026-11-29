const TOKEN_KEY = 'bookeasy.token';

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get();
  const isFormData = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method,
    headers: { ...(!isFormData && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new Error(data?.error || 'Something went wrong. Please try again');
  }
  return data;
}

async function documentPreview(path) {
  const token = tokenStore.get();
  const res = await fetch(`/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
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
  info: () => request('/info'),
  specialties: () => request('/specialties'),
  services: () => request('/services'),
  extraServices: () => request('/extra-services'),
  requestExtraService: (body) => request('/extra-service-requests', { method: 'POST', body }),
  staff: () => request('/staff'),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  registerDoctor: (body) => request('/auth/register-doctor', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  myAppointments: () => request('/appointments'),
  book: (body) => request('/appointments', { method: 'POST', body }),
  cancel: (id) => request(`/appointments/${id}/cancel`, { method: 'PATCH' }),
  admin: {
    stats: () => request('/admin/stats'),
    commission: () => request('/admin/settings/commission'),
    saveCommission: (commission_per_completed) => request('/admin/settings/commission', { method: 'PUT', body: { commission_per_completed } }),
    appointments: (p) => request(`/admin/appointments${qs(p)}`),
    setStatus: (id, status) => request(`/admin/appointments/${id}`, { method: 'PATCH', body: { status } }),
    services: () => request('/admin/services'),
    saveService: (id, body) => (id ? request(`/admin/services/${id}`, { method: 'PUT', body }) : request('/admin/services', { method: 'POST', body })),
    extraServices: () => request('/admin/extra-services'),
    saveExtraService: (id, body) => (id
      ? request(`/admin/extra-services/${id}`, { method: 'PUT', body })
      : request('/admin/extra-services', { method: 'POST', body })),
    deleteExtraService: (id) => request(`/admin/extra-services/${id}`, { method: 'DELETE' }),
    extraServiceRequests: () => request('/admin/extra-service-requests'),
    setExtraServiceRequestStatus: (id, status) => request(`/admin/extra-service-requests/${id}`, { method: 'PATCH', body: { status } }),
    doctorApplications: () => request('/admin/doctor-applications'),
    setDoctorApplicationStatus: (id, status) => request(`/admin/doctor-applications/${id}/status`, { method: 'PATCH', body: { status } }),
    previewDoctorDocument: (id, type) => documentPreview(`/admin/doctor-applications/${id}/documents/${type}`),
  },
  doctor: {
    profile: () => request('/doctor/profile'),
    saveProfile: (body) => request('/doctor/profile', { method: 'PUT', body }),
    services: () => request('/doctor/services'),
    saveService: (id, body) => (id
      ? request(`/doctor/services/${id}`, { method: 'PUT', body })
      : request('/doctor/services', { method: 'POST', body })),
    deleteService: (id) => request(`/doctor/services/${id}`, { method: 'DELETE' }),
    appointments: (page = 1) => request(`/doctor/appointments${qs({ page })}`),
    complete: (id) => request(`/doctor/appointments/${id}/complete`, { method: 'PATCH' }),
  },
};
