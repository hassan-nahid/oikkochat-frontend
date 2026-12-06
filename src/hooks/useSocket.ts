import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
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

    let hadDisconnected = false;
    const handleDisconnect = () => {
      hadDisconnected = true;
    };
    const handleConnect = () => {
      if (hadDisconnected) {
        hadDisconnected = false;
        window.dispatchEvent(new CustomEvent('oikko:socket-reconnected'));
      }
    };

    // Periodic silent refresh check while app stays open
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        void ensureFreshAccessToken();
      }
    }, 10 * 60 * 1000);

    // Capacitor native foreground resume listener (more reliable than visibilitychange on Android)
    const appStateListener = Capacitor.isNativePlatform()
      ? CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            void handleResume();
          }
        })
      : null;

    s.on('connect_error', handleConnectError);
    s.on('disconnect', handleDisconnect);
    s.on('connect', handleConnect);
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('online', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      window.clearInterval(refreshInterval);
      s.off('connect_error', handleConnectError);
      s.off('disconnect', handleDisconnect);
      s.off('connect', handleConnect);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('online', handleResume);
      window.removeEventListener('focus', handleResume);
      if (appStateListener) {
        void appStateListener.then((h) => h.remove());
      }
      unsubscribe();
    };
  }, [isAuthenticated]);

  return socketInstance;
};
