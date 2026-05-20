// frontend/src/utils/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

// Response interceptor — auto-refresh token on 401
api.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('tb_refresh');
      if (refreshToken) {
        try {
          const { data } = await axios.post(
            `${import.meta.env.VITE_API_URL}/auth/refresh`,
            { refreshToken }
          );
          localStorage.setItem('tb_token', data.token);
          api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
          original.headers['Authorization'] = `Bearer ${data.token}`;
          return api(original);
        } catch {
          localStorage.removeItem('tb_token');
          localStorage.removeItem('tb_refresh');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;