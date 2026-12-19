import axios from 'axios';

const TOKEN_KEY = 'applytrack_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Dev: '/api' is proxied by Vite. Production: set VITE_API_URL to the deployed backend.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Let the app react when a session expires (any protected call returning 401).
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  }
);

/* ---- Auth ---- */
export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data.user),
  updateMe: (data) => api.put('/auth/me', data).then((r) => r.data.data.user),
  deleteMe: (password) => api.delete('/auth/me', { data: { password } }).then((r) => r.data),
};

/* ---- Applications ---- */
export const applicationApi = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data.data),
  get: (id) => api.get(`/applications/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/applications', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/applications/${id}`, data).then((r) => r.data.data),
  updateStatus: (id, status) => api.patch(`/applications/${id}/status`, { status }).then((r) => r.data.data),
  remove: (id) => api.delete(`/applications/${id}`).then((r) => r.data),
};

/* ---- Dashboard ---- */
export const dashboardApi = {
  stats: () => api.get('/dashboard/stats').then((r) => r.data.data),
  upcoming: () => api.get('/dashboard/upcoming').then((r) => r.data.data),
};

export default api;
