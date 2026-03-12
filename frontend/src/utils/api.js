import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authAPI = {
  login: (accessCode) => api.post('/auth/login', { access_code: accessCode }),
};

export const usersAPI = {
  getAll: () => api.get('/users'),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
};

export const timesheetsAPI = {
  getAll: (params) => api.get('/timesheets', { params }),
  create: (data) => api.post('/timesheets', data),
  update: (id, data) => api.put(`/timesheets/${id}`, data),
  delete: (id) => api.delete(`/timesheets/${id}`),
  punch: (data) => api.post('/timesheets/punch', data),
};

export const machinesAPI = {
  getAll: () => api.get('/machines'),
  create: (data) => api.post('/machines', data),
  delete: (id) => api.delete(`/machines/${id}`),
};

export const reportsAPI = {
  getStats: (params) => api.get('/reports/stats', { params }),
  getGlobalStats: () => api.get('/reports/global-stats'),
};

export const salariesAPI = {
  calculate: (params) => api.get('/salaries/calculate', { params }),
};

export const contactAPI = {
  submit: (data) => api.post('/contact', data),
};