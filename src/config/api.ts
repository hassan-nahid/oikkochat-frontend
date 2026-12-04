import axios from 'axios';
import { getSocket, initializeSocket } from './socket';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

/**
 * Refresh access token using either httpOnly cookie or localStorage refreshToken (critical for mobile PWAs where 3rd-party cookies are blocked).
 * Deduplicates concurrent refresh calls and updates the live Socket.IO token automatically.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const storedRefreshToken = localStorage.getItem('refreshToken');
      const response = await axios.post(
        `${API_BASE_URL}/auth/refresh-token`,
        storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
        { withCredentials: true }
      );

      const newAccessToken: string | undefined = response.data?.data?.accessToken;
      if (!newAccessToken) return null;

      localStorage.setItem('accessToken', newAccessToken);

      const existingSocket = getSocket();
      if (existingSocket) {
        existingSocket.auth = { token: newAccessToken };
        if (!existingSocket.connected) {
          existingSocket.connect();
        }
      } else {
        const s = initializeSocket(newAccessToken);
        s.connect();
      }

      return newAccessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for automatic token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      const newAccessToken = await refreshAccessToken();
      if (newAccessToken) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      }

      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
