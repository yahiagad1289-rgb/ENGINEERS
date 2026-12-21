const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getToken() {
  return localStorage.getItem('token');
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error || data.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload, auth: false }),

  // User
  getMe: () => apiRequest('/users/me'),
  updateMe: (payload) => apiRequest('/users/me', { method: 'PATCH', body: payload }),
  getMyStats: () => apiRequest('/users/me/stats'),

  // Bikes & Stations & Plans
  getStations: () => apiRequest('/stations', { auth: false }),
  getBikes: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/bikes${suffix}`, { auth: false });
  },
  getBike: (id) => apiRequest(`/bikes/${id}`, { auth: false }),
  getPricingPlans: () => apiRequest('/pricing-plans', { auth: false }),

  // Rentals
  bookBike: (payload) => apiRequest('/rentals/book', { method: 'POST', body: payload }),
  unlockBike: (bikeId, payload) => apiRequest(`/bikes/${bikeId}/unlock`, { method: 'POST', body: payload }),
  startBooking: (rentalId) => apiRequest(`/rentals/${rentalId}/start`, { method: 'POST' }),
  cancelRental: (rentalId) => apiRequest(`/rentals/${rentalId}/cancel`, { method: 'POST' }),
  endRental: (rentalId, payload = {}) => apiRequest(`/rentals/${rentalId}/end`, { method: 'POST', body: payload }),
  getRentalHistory: () => apiRequest('/rentals/history'),

  // Reports
  submitReport: (payload) => apiRequest('/reports', { method: 'POST', body: payload }),
  getMyReports: () => apiRequest('/reports/my'),

  // Admin
  getAdminStats: () => apiRequest('/admin/stats'),
  getAdminUsers: () => apiRequest('/admin/users'),
  getAdminRentals: () => apiRequest('/admin/rentals'),
  createBike: (payload) => apiRequest('/bikes', { method: 'POST', body: payload }),
  updateBike: (id, payload) => apiRequest(`/bikes/${id}`, { method: 'PATCH', body: payload }),
  deleteBike: (id) => apiRequest(`/bikes/${id}`, { method: 'DELETE' }),
  createStation: (payload) => apiRequest('/stations', { method: 'POST', body: payload }),
  updateStation: (id, payload) => apiRequest(`/stations/${id}`, { method: 'PATCH', body: payload }),
  deleteStation: (id) => apiRequest(`/stations/${id}`, { method: 'DELETE' }),
  getAdminReports: (status) => apiRequest(`/reports${status ? `?status=${status}` : ''}`),
  updateReportStatus: (id, status) => apiRequest(`/reports/${id}`, { method: 'PATCH', body: { status } }),
};
