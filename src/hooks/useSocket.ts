import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { useAppSelector } from './useRedux';
import { initializeSocket, disconnectSocket, getSocket, subscribeSocket } from '../config/socket';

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

    if (isAuthenticated) {
      const token = localStorage.getItem('accessToken');
      if (token) {
        const s = initializeSocket(token);
        if (!s.connected) {
          s.connect();
        }
      }
    } else {
      const existing = getSocket();
      if (existing?.connected) {
        disconnectSocket();
      }
    }

    return () => {
      unsubscribe();
    };
  }, [isAuthenticated]);

  return socketInstance;
};
