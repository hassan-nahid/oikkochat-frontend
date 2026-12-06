import { io, Socket } from 'socket.io-client';

const DEFAULT_SOCKET_URL = import.meta.env.PROD
  ? 'https://oikkochat-backend.onrender.com'
  : 'http://localhost:5000';

function normalizeSocketUrl(raw?: string): string {
  const value = (raw || DEFAULT_SOCKET_URL).trim();
  try {
    return new URL(value).origin;
  } catch {
    return value.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
  }
}

const SOCKET_URL = normalizeSocketUrl(import.meta.env.VITE_SOCKET_URL);

let socket: Socket | null = null;
const socketSubscribers = new Set<(s: Socket | null) => void>();

function notifySubscribers() {
  socketSubscribers.forEach((cb) => cb(socket));
}

export const subscribeSocket = (cb: (s: Socket | null) => void) => {
  socketSubscribers.add(cb);
  return () => {
    socketSubscribers.delete(cb);
  };
};

export const initializeSocket = (token: string): Socket => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      auth: {
        token,
      },
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });
    notifySubscribers();
  } else {
    socket.auth = { token };
  }
  return socket;
};

export const getSocket = (): Socket | null => {
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    notifySubscribers();
  }
};

export default { initializeSocket, getSocket, disconnectSocket, subscribeSocket };
