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

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

/**
 * Play a repeating modern melodic ringtone for incoming calls + mobile vibration.
 * Returns a stop() cleanup function.
 */
export function startIncomingRingtone(): () => void {
  if (!isSoundEnabled()) return () => undefined;

  const playBurst = () => {
    try {
      const ctx = getOrCreateAudioContext();
      if (!ctx) return;

      const notes = [659.25, 783.99, 987.77, 783.99]; // E5 - G5 - B5 - G5
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.14;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([250, 150, 250]);
      }
    } catch {
      // Ignore autoplay blocks
    }
  };

  playBurst();
  const intervalId = window.setInterval(playBurst, 2000);

  return () => {
    window.clearInterval(intervalId);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(0);
    }
  };
}

/**
 * Play a soft outgoing dial ringback tone ("tuuu... tuuu...") while calling.
 * Returns a stop() cleanup function.
 */
export function startOutgoingRingtone(): () => void {
  if (!isSoundEnabled()) return () => undefined;

  const playPulse = () => {
    try {
      const ctx = getOrCreateAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(440, now);
      osc2.frequency.setValueAtTime(480, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.04);
      gain.gain.setValueAtTime(0.07, now + 0.85);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.05);
      osc2.stop(now + 1.05);
    } catch {
      // Ignore autoplay blocks
    }
  };

  playPulse();
  const intervalId = window.setInterval(playPulse, 3000);

  return () => {
    window.clearInterval(intervalId);
  };
}
