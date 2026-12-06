import axios, { AxiosError } from 'axios';
import { getSocket, initializeSocket } from './socket';

const DEFAULT_API_BASE = import.meta.env.PROD
  ? 'https://oikkochat-backend.onrender.com/api/v1'
  : 'http://localhost:5000/api/v1';

function normalizeApiBaseUrl(raw?: string): string {
  const value = (raw || DEFAULT_API_BASE).trim();
  try {
    const parsed = new URL(value);
    return `${parsed.origin}/api/v1`;
  } catch {
    const cleaned = value.replace(/\/+$/, '');
    return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`;
  }
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface RefreshResult {
  accessToken: string | null;
  authInvalid: boolean;
}

let refreshPromise: Promise<RefreshResult> | null = null;

/**
 * Decode JWT exp claim (without verifying signature) to proactively refresh before expiry.
 */
export function isTokenExpiringSoon(token: string | null, bufferSeconds = 120): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (!payload.exp) return false;
    return Date.now() / 1000 >= payload.exp - bufferSeconds;
  } catch {
    return false;
  }
}

function clearLocalSessionAndRedirect() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  if (window.location.pathname !== '/login') {
    window.location.replace('/login');
  }
}

/**
 * Refresh access token using either httpOnly cookie or localStorage refreshToken
 * (critical for mobile PWAs & Capacitor WebViews where 3rd-party cookies are blocked).
 * Persists rotated refreshToken, deduplicates concurrent calls, and NEVER logs out on transient network/5xx errors.
 */
export async function refreshAccessTokenDetailed(): Promise<RefreshResult> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async (): Promise<RefreshResult> => {
    try {
      const storedRefreshToken = localStorage.getItem('refreshToken');
      const response = await axios.post(
        `${API_BASE_URL}/auth/refresh-token`,
        storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
        { withCredentials: true, timeout: 15000 }
      );

      const newAccessToken: string | undefined = response.data?.data?.accessToken;
      const newRefreshToken: string | undefined = response.data?.data?.refreshToken;

      if (!newAccessToken) {
        return { accessToken: null, authInvalid: false };
      }

      localStorage.setItem('accessToken', newAccessToken);
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }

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

      return { accessToken: newAccessToken, authInvalid: false };
    } catch (err) {
      const axiosErr = err as AxiosError;
      const status = axiosErr.response?.status;
      // Only treat explicit 400/401/403 from the refresh endpoint as an expired/revoked session
      const authInvalid = status === 400 || status === 401 || status === 403;
      return { accessToken: null, authInvalid };
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function refreshAccessToken(): Promise<string | null> {
  const result = await refreshAccessTokenDetailed();
  return result.accessToken;
}

export async function ensureFreshAccessToken(): Promise<string | null> {
  const current = localStorage.getItem('accessToken');
  if (current && !isTokenExpiringSoon(current)) {
    return current;
  }
  const hasRefresh = Boolean(localStorage.getItem('refreshToken'));
  if (!current && !hasRefresh) return null;

  const { accessToken, authInvalid } = await refreshAccessTokenDetailed();
  if (authInvalid) {
    clearLocalSessionAndRedirect();
    return null;
  }
  return accessToken || current;
}

// Request interceptor to attach fresh access token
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

const PUBLIC_AUTH_PATHS = ['/auth/login', '/user/register', '/auth/refresh-token', '/otp/'];

function isPublicAuthRequest(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

// Response interceptor for automatic token refresh without false logouts on offline/cold-start
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthRequest(originalRequest.url)
    ) {
      const hasSession = Boolean(
        localStorage.getItem('accessToken') || localStorage.getItem('refreshToken')
      );
      if (!hasSession) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      const { accessToken, authInvalid } = await refreshAccessTokenDetailed();
      if (accessToken) {
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      }

      if (authInvalid) {
        clearLocalSessionAndRedirect();
      }
    }

    return Promise.reject(error);
  }
);

export default api;
