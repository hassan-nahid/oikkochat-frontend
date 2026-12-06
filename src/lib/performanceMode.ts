export type PerformancePreference = 'auto' | 'lite' | 'full';

const STORAGE_KEY = 'oikko_perf_mode';
const LITE_CLASS = 'oikko-lite';
export const PERF_MODE_EVENT = 'oikko:perf-mode-change';

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

/**
 * Conservatively detects low-RAM / legacy budget devices (e.g., 2GB-3GB Android phones
 * such as Vivo Y91c) so high-performance phones remain 100% untouched in Full mode.
 */
export function isLowEndDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  const nav = navigator as NavigatorWithMemory;

  // 1. Explicit RAM hint: <= 3GB RAM (Vivo Y91c reports 2)
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3) {
    return true;
  }

  // 2. Older Android WebView fallback when deviceMemory is unavailable:
  //    Android 8/9/10 WebView with <= 4 CPU cores on a narrow mobile screen
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const androidMatch = ua.match(/Android\s+(\d+)/i);
  const androidMajor = androidMatch ? Number(androidMatch[1]) : null;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 8;

  if (isAndroid && androidMajor !== null && androidMajor <= 9 && cores <= 4) {
    return true;
  }

  // 3. Respect explicit OS reduced-motion accessibility setting
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }

  return false;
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
  return isLowEndDevice();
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
