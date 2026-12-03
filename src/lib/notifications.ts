const SOUND_KEY = 'oikko_sound_enabled';
const BROWSER_NOTIF_KEY = 'oikko_browser_notif_enabled';

let audioCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  const val = localStorage.getItem(SOUND_KEY);
  return val === null ? true : val === 'true';
}

export function setSoundEnabled(enabled: boolean): void {
  localStorage.setItem(SOUND_KEY, String(enabled));
}

export function isBrowserNotifEnabled(): boolean {
  const val = localStorage.getItem(BROWSER_NOTIF_KEY);
  return val === null ? true : val === 'true';
}

export function setBrowserNotifEnabled(enabled: boolean): void {
  localStorage.setItem(BROWSER_NOTIF_KEY, String(enabled));
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.requestPermission();
}

/**
 * Play a subtle, pleasant two-tone message chime using Web Audio API (no external audio file needed).
 */
export function playMessageSound(): void {
  if (!isSoundEnabled() || typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => undefined);
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08); // A5

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // Ignore autoplay restrictions before user interaction
  }
}

export function showBrowserNotification(title: string, body: string, icon?: string): void {
  if (!isBrowserNotifEnabled()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  if (!document.hidden) return;

  try {
    const notif = new Notification(title, {
      body,
      icon: icon || '/oikko.svg',
      silent: true,
    });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
  } catch {
    // Ignore unsupported environments
  }
}
