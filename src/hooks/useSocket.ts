import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useAppSelector } from './useRedux';
import { initializeSocket, disconnectSocket, getSocket, subscribeSocket } from '../config/socket';
import { ensureFreshAccessToken, refreshAccessToken } from '../config/api';

export const useSocket = (): Socket | null => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [socketInstance, setSocketInstance] = useState<Socket | null>(() => {
    const existing = getSocket();
    if (existing) return existing;
    const token = localStorage.getItem('accessToken');
    if (isAuthenticated && token) {
      return initializeSocket(token);
    }
    return null;
  });

  useEffect(() => {
    const unsubscribe = subscribeSocket((s) => {
      setSocketInstance(s);
    });

    if (!isAuthenticated) {
      const existing = getSocket();
      if (existing?.connected) {
        disconnectSocket();
      }
      return () => unsubscribe();
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
      return () => unsubscribe();
    }

    const s = initializeSocket(token);

    // Ensure token is fresh before connecting (critical when resuming PWA or Capacitor app)
    void ensureFreshAccessToken().then((fresh) => {
      if (fresh) {
        s.auth = { token: fresh };
      }
      if (!s.connected) {
        s.connect();
      }
    });

    // Automatically refresh JWT if socket rejects stale token on reconnect
    let refreshing = false;
    const handleConnectError = async (err: Error) => {
      if (err.message === 'Authentication error' && !refreshing) {
        refreshing = true;
        const newToken = await refreshAccessToken();
        refreshing = false;
        if (newToken) {
          s.auth = { token: newToken };
          s.connect();
        }
      }
    };

    // Proactively refresh expiring token & reconnect when mobile PWA / Capacitor resumes
    const handleResume = async () => {
      if (document.visibilityState === 'hidden') return;
      const freshToken = await ensureFreshAccessToken();
      if (!freshToken) return;
      s.auth = { token: freshToken };
      if (!s.connected) {
        s.connect();
      }
    };

    // Periodic silent refresh check while app stays open
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        void ensureFreshAccessToken();
      }
    }, 10 * 60 * 1000);

    s.on('connect_error', handleConnectError);
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('online', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      window.clearInterval(refreshInterval);
      s.off('connect_error', handleConnectError);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('online', handleResume);
      window.removeEventListener('focus', handleResume);
      unsubscribe();
    };
  }, [isAuthenticated]);

  return socketInstance;
};
