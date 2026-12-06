import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { StatusBar, Style } from '@capacitor/status-bar';
import { toast } from 'sonner';
import { useSocket } from './hooks/useSocket';
import { useAppDispatch, useAppSelector } from './hooks/useRedux';
import { getMe, setUser } from './store/slices/authSlice';
import { updateFriendsList, updateReceivedRequests, updateSentRequests, updateFriendOnlineStatus } from './store/slices/friendsSlice';
import { addOnlineUser, removeOnlineUser, setOnlineUsers } from './store/slices/chatSlice';
import { getSocket, initializeSocket } from './config/socket';
import { clearIncomingCallNotification } from './lib/capacitorPush';
import {
  getAppLockTimeoutMs,
  isAppLockEnabled,
  isBiometricPromptInProgress,
} from './lib/appLock';
import AppLockScreen from './components/AppLockScreen';
import type { IUser } from './types';

const App = () => {
  useSocket();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [appLocked, setAppLocked] = useState<boolean>(() => isAuthenticated && isAppLockEnabled());
  const backgroundedAtRef = useRef<number | null>(null);

  // Configure native Capacitor StatusBar + Google OAuth deep-link callback (me.oikko.app://)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // MainActivity handles Android WindowInsetsCompat natively (edge-to-edge + cutouts + IME);
    // set dark status bar styling cleanly without conflicting overlay flags.
    void StatusBar.setBackgroundColor({ color: '#05070a' }).catch(() => undefined);
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);

    const handleIncomingUrl = async (url?: string | null) => {
      if (!url) return;

      // Native Android CallStyle Answer / Decline / Open deep links
      if (url.startsWith('me.oikko.app://call/')) {
        setAppLocked(false);
        void clearIncomingCallNotification();
        const action = url.replace('me.oikko.app://call/', '').split(/[?#]/)[0];
        if (action === 'answer' || action === 'decline') {
          sessionStorage.setItem('oikko_pending_call_action', action);
          window.dispatchEvent(new CustomEvent('oikko:call-action', { detail: action }));
        }
        if (window.location.pathname !== '/chat') {
          navigate('/chat', { replace: true });
        }
        return;
      }

      if (!url.startsWith('me.oikko.app://auth/google/callback')) return;

      try {
        await Browser.close().catch(() => undefined);
        const hashIdx = url.indexOf('#');
        const hashParams = new URLSearchParams(hashIdx >= 0 ? url.slice(hashIdx + 1) : '');
        const accessToken = hashParams.get('accessToken');
        const refreshToken = hashParams.get('refreshToken');

        if (!accessToken) {
          toast.error('Google sign-in failed. Please try again.');
          return;
        }

        localStorage.setItem('accessToken', accessToken);
        if (refreshToken) {
          localStorage.setItem('refreshToken', refreshToken);
        }

        const result = await dispatch(getMe());
        if (getMe.fulfilled.match(result) && result.payload) {
          localStorage.setItem('user', JSON.stringify(result.payload));
          dispatch(setUser(result.payload));
          const s = initializeSocket(accessToken);
          if (!s.connected) s.connect();
          toast.success('Signed in with Google');
          navigate('/chat', { replace: true });
        } else {
          toast.error('Failed to load Google profile');
        }
      } catch {
        toast.error('Google sign-in failed');
      }
    };

    // Handle cold-start deep links (e.g. Answer/Decline tapped when app was completely killed)
    void CapApp.getLaunchUrl()
      .then((res) => handleIncomingUrl(res?.url))
      .catch(() => undefined);

    const listenerPromise = CapApp.addListener('appUrlOpen', ({ url }) => {
      void handleIncomingUrl(url);
    });

    return () => {
      void listenerPromise.then((h) => h.remove());
    };
  }, [dispatch, navigate]);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    // Always fetch fresh user data when token exists, regardless of isAuthenticated state
    // (isAuthenticated can be true from localStorage but data might be stale)
    if (token) {
      dispatch(getMe()).then((result) => {
        if (result.meta.requestStatus === 'fulfilled' && result.payload) {
          const userData = result.payload as IUser;
          
          // Update friends list from user data (check if populated)
          if (userData.friends && userData.friends.length > 0) {
            const firstFriend = userData.friends[0];
            if (typeof firstFriend === 'object' && firstFriend._id) {
              // Friends are populated
              dispatch(updateFriendsList(userData.friends as IUser[]));
            }
          }
          
          // Update friend requests (check if populated)
          if (userData.pendingRequests && userData.pendingRequests.length > 0) {
            const firstRequest = userData.pendingRequests[0];
            if (typeof firstRequest === 'object' && firstRequest._id) {
              dispatch(updateReceivedRequests(userData.pendingRequests as IUser[]));
            }
          }
          
          if (userData.sentRequests && userData.sentRequests.length > 0) {
            const firstRequest = userData.sentRequests[0];
            if (typeof firstRequest === 'object' && firstRequest._id) {
              dispatch(updateSentRequests(userData.sentRequests as IUser[]));
            }
          }
        }
      });
    }
  }, [dispatch]);

  // Global socket event listeners for online status
  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = getSocket();
    if (!socket) return;

    // Listen for initial online friends list
    const handleOnlineFriendsList = (data: { onlineFriends: string[] }) => {
      dispatch(setOnlineUsers(data.onlineFriends));
      
      // Update each friend's online status
      data.onlineFriends.forEach((userId: string) => {
        dispatch(updateFriendOnlineStatus({ userId, isOnline: true }));
      });
    };

    // Listen for friend coming online
    const handleUserOnline = (data: { userId: string; timestamp: Date }) => {
      dispatch(addOnlineUser(data.userId));
      dispatch(updateFriendOnlineStatus({ userId: data.userId, isOnline: true }));
    };

    // Listen for friend going offline
    const handleUserOffline = (data: { userId: string; lastSeen: Date }) => {
      dispatch(removeOnlineUser(data.userId));
      dispatch(updateFriendOnlineStatus({ userId: data.userId, isOnline: false }));
    };

    socket.on('online-friends-list', handleOnlineFriendsList);
    socket.on('user-online', handleUserOnline);
    socket.on('user-offline', handleUserOffline);

    return () => {
      socket.off('online-friends-list', handleOnlineFriendsList);
      socket.off('user-online', handleUserOnline);
      socket.off('user-offline', handleUserOffline);
    };
  }, [isAuthenticated, dispatch]);

  // Optional App Lock lifecycle (only active when user explicitly enables it in Settings -> Security)
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleBackground = () => {
      if (isBiometricPromptInProgress()) return;
      if (isAppLockEnabled()) {
        backgroundedAtRef.current = Date.now();
      }
    };

    const handleForeground = () => {
      if (isBiometricPromptInProgress()) {
        backgroundedAtRef.current = null;
        return;
      }
      if (!isAppLockEnabled()) {
        setAppLocked(false);
        return;
      }
      if (backgroundedAtRef.current !== null) {
        const elapsed = Date.now() - backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (elapsed >= getAppLockTimeoutMs()) {
          setAppLocked(true);
        }
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        handleBackground();
      } else {
        handleForeground();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    const appStateListener = Capacitor.isNativePlatform()
      ? CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            handleForeground();
          } else {
            handleBackground();
          }
        })
      : null;

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (appStateListener) {
        void appStateListener.then((h) => h.remove());
      }
    };
  }, [isAuthenticated]);

  return isAuthenticated && appLocked ? (
    <AppLockScreen open onUnlock={() => setAppLocked(false)} />
  ) : null;
}
export default App