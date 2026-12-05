import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { App as CapApp } from '@capacitor/app';
import api, { ensureFreshAccessToken } from '../config/api';

const FCM_TOKEN_KEY = 'oikko_fcm_token';
let initialized = false;

/**
 * Initializes native Firebase FCM push notifications & foreground token refresh
 * when running inside a Capacitor Android/iOS build. Safe no-op on web browsers.
 */
export async function initCapacitorPush(): Promise<void> {
  if (initialized || !Capacitor.isNativePlatform()) return;
  initialized = true;

  try {
    // 1. Refresh JWT proactively whenever native app returns to foreground
    await CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void ensureFreshAccessToken();
      }
    });

    // 1b. Android hardware back button: close open modals/drawer/chat before minimizing app
    await CapApp.addListener('backButton', ({ canGoBack }) => {
      const ev = new CustomEvent('oikko:android-back', { cancelable: true });
      const handled = !window.dispatchEvent(ev);
      if (handled) return;
      if (canGoBack) {
        window.history.back();
      } else {
        void CapApp.minimizeApp();
      }
    });

    // 2. Request native OS push permission
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') return;

    // 3. Create high-priority Android notification channel matching backend payload
    if (Capacitor.getPlatform() === 'android') {
      await PushNotifications.createChannel({
        id: 'oikko_messages',
        name: 'Oikko.me Messages & Calls',
        description: 'Encrypted messages and incoming HD call alerts',
        importance: 5,
        visibility: 1,
        sound: 'default',
        vibration: true,
      });
    }

    // 4. Listen for FCM device token and register with backend
    await PushNotifications.addListener('registration', async (token) => {
      if (!token.value) return;
      localStorage.setItem(FCM_TOKEN_KEY, token.value);
      try {
        await api.post('/user/push/fcm-token', { token: token.value });
      } catch {
        // Retry automatically on next app launch
      }
    });

    // 5. Handle tapping a notification while app is in background/killed
    await PushNotifications.addListener('pushNotificationActionPerformed', () => {
      if (window.location.pathname !== '/chat') {
        window.location.assign('/chat');
      }
    });

    await PushNotifications.register();
  } catch {
    initialized = false;
  }
}

/**
 * Immediately clears any active Android/iOS incoming call notification & ringtone.
 */
export async function clearIncomingCallNotification(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await PushNotifications.removeAllDeliveredNotifications();
  } catch {
    // Non-blocking
  }
}

/**
 * Unregisters the current device's FCM token from the backend on logout.
 */
export async function unregisterCapacitorPush(): Promise<void> {
  const token = localStorage.getItem(FCM_TOKEN_KEY);
  if (!token) return;
  localStorage.removeItem(FCM_TOKEN_KEY);
  try {
    await api.delete('/user/push/fcm-token', { data: { token } });
  } catch {
    // Non-blocking cleanup
  }
}
