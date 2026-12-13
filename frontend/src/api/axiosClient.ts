import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'eventpass_token';
export const USER_STORAGE_KEY = 'eventpass_user';

function resolveApiBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://localhost:5000/api';
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
    return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
  }
  const hostOnly = trimmed.split(':')[0];
  const fullHost =
    hostOnly !== 'localhost' && !hostOnly.includes('.') ? `${hostOnly}.onrender.com` : trimmed;
  return `https://${fullHost}/api`;
}

const baseURL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const axiosClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = String(error.config?.url ?? '');
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    }
    return Promise.reject(error);
  }
);
