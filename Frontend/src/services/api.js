import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach token dynamically from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for unified error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const code = error.response.data?.code;
      if (code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN' || code === 'USER_INACTIVE') {
        localStorage.removeItem('token');
        localStorage.removeItem('adminToken');
        localStorage.removeItem('user');
        if (
          !window.location.pathname.includes('/employee-login') &&
          !window.location.pathname.includes('/admin-login') &&
          window.location.pathname !== '/'
        ) {
          window.location.href = '/employee-login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authApi = {
  loginEmployee: (data) => api.post('/loginEmployee', data),
  loginAdmin: (data) => api.post('/loginAdmin', data),
  createEmployee: (data) => api.post('/createEmployee', data),
  createAdmin: (data) => api.post('/createAdmin', data),
  getMe: () => api.get('/me'),
  verifyToken: (data) => api.post('/verify-token', data),
  forgotPassword: (data) => api.post('/forgot-password', data),
  logout: () => api.post('/logout'),
};

// Task endpoints
export const taskApi = {
  list: (params) => api.get('/tasks', { params }),
  getById: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.patch(`/tasks/${id}`, data),
  updateStatus: (id, status, position) => api.patch(`/tasks/${id}/status`, { status, position }),
  delete: (id) => api.delete(`/tasks/${id}`),
  // Comments
  listComments: (taskId) => api.get(`/tasks/${taskId}/comments`),
  addComment: (taskId, content) => api.post(`/tasks/${taskId}/comments`, { content }),
  updateComment: (taskId, commentId, content) => api.patch(`/tasks/${taskId}/comments/${commentId}`, { content }),
  deleteComment: (taskId, commentId) => api.delete(`/tasks/${taskId}/comments/${commentId}`),
  // Attachments
  uploadAttachment: (taskId, formData) =>
    api.post(`/tasks/${taskId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteAttachment: (taskId, attachmentId) => api.delete(`/tasks/${taskId}/attachments/${attachmentId}`),
  getDownloadUrl: (taskId, attachmentId) => `${API_BASE_URL}/tasks/${taskId}/attachments/${attachmentId}/download`,
};

// Analytics endpoints
export const analyticsApi = {
  get: (params) => api.get('/analytics', { params }),
};

// Notification endpoints
export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  triggerReminders: () => api.post('/notifications/run-reminders'),
};

// Users / Employees endpoints
export const userApi = {
  list: (params) => api.get('/users', { params }),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.patch(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  getAllEmployees: () => api.get('/allEmployees'),
};

// Teams endpoints
export const teamApi = {
  list: () => api.get('/teams'),
  create: (data) => api.post('/teams', data),
  update: (id, data) => api.patch(`/teams/${id}`, data),
  delete: (id) => api.delete(`/teams/${id}`),
};

// Projects endpoints
export const projectApi = {
  getEmployeeProjects: () => api.get('/fetchEmployeeProjects'),
  getCompletedProjects: () => api.get('/fetchCompletedProject'),
  create: (data) => api.post('/createProject', data),
  setCompleted: (id) => api.post('/setProjectCompleted', { id }),
  delete: (id) => api.delete(`/projects/${id}`),
};

// App Settings endpoints
export const settingsApi = {
  get: () => api.get('/settings'),
  update: (data) => api.patch('/settings', data),
};

export default api;
