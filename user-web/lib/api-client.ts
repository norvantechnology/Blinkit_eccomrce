import axios from 'axios';
import { getAccessToken } from '@/lib/auth';
import { refreshUserTokens, forceLogout } from '@/lib/token-refresh';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    try {
      const rawLoc = window.localStorage.getItem('bk_selected_location');
      if (rawLoc) {
        const parsed = JSON.parse(rawLoc) as { storeId?: string | null };
        if (parsed?.storeId) {
          config.headers['x-store-id'] = parsed.storeId;
        }
      }
    } catch {
      /* ignore */
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const tokens = await refreshUserTokens();
      if (tokens) {
        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return apiClient(originalRequest);
      }
      forceLogout();
    }
    return Promise.reject(error);
  },
);

export default apiClient;
