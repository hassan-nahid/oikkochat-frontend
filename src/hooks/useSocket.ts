import { useEffect } from 'react';
import { useAppSelector } from './useRedux';
import { initializeSocket, disconnectSocket, getSocket } from '../config/socket';

export const useSocket = () => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      const token = localStorage.getItem('accessToken');
      
      if (token) {
        const socket = initializeSocket(token);
        
        // Connect the socket
        if (!socket.connected) {
          socket.connect();
        }

        // Socket connection events
        socket.on('connect', () => {
          console.log('✅ Socket connected successfully!');
        });

        socket.on('connect_error', (error) => {
          console.error('❌ Socket connection error:', error.message);
        });

        socket.on('disconnect', (reason) => {
          console.log('🔌 Socket disconnected:', reason);
        });

        return () => {
          console.log('🔌 Cleaning up socket connection...');
          disconnectSocket();
        };
      }
    } else {
      // Disconnect socket if not authenticated
      const socket = getSocket();
      if (socket?.connected) {
        console.log('🔌 Disconnecting socket (not authenticated)...');
        disconnectSocket();
      }
    }
  }, [isAuthenticated]);
};
