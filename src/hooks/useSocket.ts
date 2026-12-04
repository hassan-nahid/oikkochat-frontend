import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useAppSelector } from './useRedux';
import { initializeSocket, disconnectSocket, getSocket, subscribeSocket } from '../config/socket';
import { refreshAccessToken } from '../config/api';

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
    if (!s.connected) {
      s.connect();
    }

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

    // Reconnect immediately when mobile PWA resumes from background or network returns
    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;
      const latestToken = localStorage.getItem('accessToken');
      if (!latestToken) return;
      s.auth = { token: latestToken };
      if (!s.connected) {
        s.connect();
      }
    };

    s.on('connect_error', handleConnectError);
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('online', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      s.off('connect_error', handleConnectError);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('online', handleResume);
      window.removeEventListener('focus', handleResume);
      unsubscribe();
    };
  }, [isAuthenticated]);

  return socketInstance;
};
