export type PerformancePreference = 'auto' | 'lite' | 'full';
export type DevicePerformanceTier = 'low' | 'mid' | 'high';

const STORAGE_KEY = 'oikko_perf_mode';
const LITE_CLASS = 'oikko-lite';
export const PERF_MODE_EVENT = 'oikko:perf-mode-change';

interface NetworkInformationLike {
  effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
  saveData?: boolean;
}

interface NavigatorWithCapabilities extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInformationLike;
}

/**
 * Classifies ANY device (budget Android, mid-range phone, flagship, or desktop)
 * into 'low' | 'mid' | 'high' using zero-cost hardware & OS signals.
 *
 * - 'low'  : <= 3GB RAM, Android <= 9, <= 2 CPU cores, or Android <= 10 with <= 4 cores
 *            (covers Vivo Y-series, Redmi A-series, Samsung A0x/J-series, Realme C-series, etc.)
 * - 'mid'  : 4GB RAM mobile devices with <= 4 cores or Android 10-11 budget chipsets
 * - 'high' : Modern 4GB+ (6-8 core) / 6GB+ / 8GB+ phones, iOS devices, and desktops
 */
export function getDevicePerformanceTier(): DevicePerformanceTier {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'high';

  const nav = navigator as NavigatorWithCapabilities;
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isMobile = isAndroid || /iPhone|iPad|iPod|Mobile/i.test(ua);
  const androidMatch = ua.match(/Android\s+(\d+)/i);
  const androidMajor = androidMatch ? Number(androidMatch[1]) : null;
  const ram = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null;

  // Low tier: clear low-RAM, low-core, or legacy Android devices
  if (ram !== null && ram <= 3) return 'low';
  if (cores !== null && cores <= 2) return 'low';
  if (isAndroid && androidMajor !== null && androidMajor <= 9) return 'low';
  if (isAndroid && androidMajor !== null && androidMajor <= 10 && cores !== null && cores <= 4) {
    return 'low';
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'low';
  }

  // Mid tier: 4GB mobile phones with modest CPU or Android 10-11
  if (isMobile && ram !== null && ram <= 4 && cores !== null && cores <= 4) {
    return 'mid';
  }
  if (isAndroid && androidMajor !== null && androidMajor <= 11 && ram !== null && ram <= 4) {
    return 'mid';
  }

  return 'high';
}

export function isConstrainedNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as NavigatorWithCapabilities).connection;
  if (!conn) return false;
  return Boolean(
    conn.saveData ||
      conn.effectiveType === 'slow-2g' ||
      conn.effectiveType === '2g' ||
      conn.effectiveType === '3g'
  );
}

export function isLowEndDevice(): boolean {
  return getDevicePerformanceTier() === 'low';
}

export function getPerformancePreference(): PerformancePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'lite' || raw === 'full' || raw === 'auto') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

export function isLiteModeActive(pref: PerformancePreference = getPerformancePreference()): boolean {
  if (pref === 'lite') return true;
  if (pref === 'full') return false;
  return getDevicePerformanceTier() === 'low';
}

export interface AdaptiveVideoProfile {
  label: 'SD' | 'HD';
  constraints: MediaTrackConstraints;
  maxBitrateBps: number | null;
}

/**
 * Returns optimal WebRTC video capture constraints & bitrate cap tailored to
 * the device's hardware tier + live mobile network conditions.
 */
export function getAdaptiveVideoProfile(): AdaptiveVideoProfile {
  const pref = getPerformancePreference();
  const tier: DevicePerformanceTier =
    pref === 'lite' ? 'low' : pref === 'full' ? 'high' : getDevicePerformanceTier();
  const slowNet = isConstrainedNetwork();

  if (tier === 'low') {
    return {
      label: 'SD',
      constraints: {
        facingMode: 'user',
        width: { ideal: 640, max: 640 },
        height: { ideal: 480, max: 480 },
        frameRate: { ideal: 20, max: 20 },
      },
      maxBitrateBps: slowNet ? 320_000 : 480_000,
    };
  }

  if (tier === 'mid' || slowNet) {
    return {
      label: 'HD',
      constraints: {
        facingMode: 'user',
        width: { ideal: 960, max: 960 },
        height: { ideal: 540, max: 540 },
        frameRate: { ideal: 24, max: 24 },
      },
      maxBitrateBps: slowNet ? 550_000 : 950_000,
    };
  }

  return {
    label: 'HD',
    constraints: {
      facingMode: 'user',
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30 },
    },
    maxBitrateBps: null,
  };
}

export function applyPerformanceMode(pref: PerformancePreference = getPerformancePreference()): boolean {
  const active = isLiteModeActive(pref);
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle(LITE_CLASS, active);
  }
  return active;
}

export function setPerformancePreference(pref: PerformancePreference): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // Ignore storage errors
  }
  const active = applyPerformanceMode(pref);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<boolean>(PERF_MODE_EVENT, { detail: active }));
  }
  return active;
}

export function initPerformanceMode(): boolean {
  return applyPerformanceMode(getPerformancePreference());
}
