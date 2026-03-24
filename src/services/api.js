import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';
const API = `${API_URL}/api`;

const api = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only redirect on 401 if not already on login page and not during initial auth check
    if (error.response?.status === 401) {
      const isOnLoginPage = window.location.pathname === '/login' || window.location.pathname === '/admin/login';
      const isAuthMeCall = error.config?.url?.includes('/auth/me');
      const isCustomerPath = window.location.pathname.startsWith('/customer');
      const isAdminPath = window.location.pathname.startsWith('/admin');

      // Don't auto-redirect if we're checking auth status or on customer/admin portal
      if (!isOnLoginPage && !isAuthMeCall && !isCustomerPath && !isAdminPath) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (phone, password) => api.post('/auth/login', { phone, password }),
  getMe: () => api.get('/auth/me'),
};

export const huiGroupAPI = {
  list: (filter) => api.get('/hui-groups', { params: filter }),
  get: (id) => api.get(`/hui-groups/${id}`),
  create: (data) => api.post('/hui-groups', data),
  update: (id, data) => api.put(`/hui-groups/${id}`, data),
  delete: (id) => api.delete(`/hui-groups/${id}`),
  getMembers: (id) => api.get(`/hui-groups/${id}/members`),
  getSchedules: (id) => api.get(`/hui-groups/${id}/schedules`),
};

export const membershipAPI = {
  add: (data) => api.post('/memberships', data),
};

export const memberAPI = {
  list: () => api.get('/members'),
  get: (id) => api.get(`/members/${id}`),
  getDetail: (id) => api.get(`/members/${id}/detail`),
  create: (data) => api.post('/members', data),
  update: (id, data) => api.put(`/members/${id}`, data),
  delete: (id) => api.delete(`/members/${id}`),
};

export const paymentAPI = {
  createQR: (data) => api.post('/payments/create-qr', data),
  get: (id) => api.get(`/payments/${id}`),
  verify: (id, note = '') => api.post(`/payments/${id}/verify`, { note }),
};

export const dashboardAPI = {
  getSummary: () => api.get('/dashboard/summary'),
  getOverduePayments: () => api.get('/dashboard/overdue-payments'),
};

// ============================================
// Customer Portal API (separate token)
// ============================================

const customerApi = axios.create({
  baseURL: API,
  headers: { 'Content-Type': 'application/json' },
});

customerApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('customer_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

customerApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isOnLoginPage = window.location.pathname === '/customer/login';
      const isAuthMeCall = error.config?.url?.includes('/customer/auth/me');
      if (!isOnLoginPage && !isAuthMeCall) {
        localStorage.removeItem('customer_token');
        localStorage.removeItem('customer_member');
        window.location.href = '/customer/login';
      }
    }
    return Promise.reject(error);
  }
);

export const customerAuthAPI = {
  login: (phone, password) => customerApi.post('/customer/auth/login', { phone, password }),
  getMe: () => customerApi.get('/customer/auth/me'),
  changePassword: (data) => customerApi.put('/customer/auth/change-password', data),
};

export const customerPortalAPI = {
  getDashboard: () => customerApi.get('/customer/dashboard'),
  getHuiGroups: () => customerApi.get('/customer/hui-groups'),
  getHuiGroupDetail: (id) => customerApi.get(`/customer/hui-groups/${id}`),
  getProfile: () => customerApi.get('/customer/profile'),
  updateProfile: (data) => customerApi.put('/customer/profile', data),
  getPayments: () => customerApi.get('/customer/payments'),
  getQR: (membershipId) => customerApi.get(`/customer/qr/${membershipId}`),
  getQRBatch: () => customerApi.get('/customer/qr-batch'),
  getStatistics: () => customerApi.get('/customer/statistics'),
  getCalendar: (months = 3) => customerApi.get(`/customer/calendar?months=${months}`),
};

export default api;