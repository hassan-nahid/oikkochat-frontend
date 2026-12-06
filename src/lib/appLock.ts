import { Capacitor, registerPlugin } from '@capacitor/core';

interface OikkoBiometricPluginInterface {
  isAvailable(): Promise<{ available: boolean }>;
  authenticate(options?: {
    title?: string;
    subtitle?: string;
  }): Promise<{ verified: boolean; unavailable?: boolean; error?: string }>;
}

const OikkoBiometric = registerPlugin<OikkoBiometricPluginInterface>('OikkoBiometric');

const LOCK_ENABLED_KEY = 'oikko_app_lock_enabled';
const LOCK_TIMEOUT_KEY = 'oikko_app_lock_timeout_ms';
const LOCK_PIN_HASH_KEY = 'oikko_app_lock_pin_hash';
export const APP_LOCK_EVENT = 'oikko:app-lock-change';

let biometricInFlight = false;
let lastBiometricFinishedAt = 0;

export function isBiometricPromptInProgress(): boolean {
  return biometricInFlight || Date.now() - lastBiometricFinishedAt < 1800;
}

export type AppLockTimeoutOption = 0 | 60_000 | 300_000;

export function isAppLockEnabled(): boolean {
  try {
    return localStorage.getItem(LOCK_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getAppLockTimeoutMs(): AppLockTimeoutOption {
  try {
    const raw = Number(localStorage.getItem(LOCK_TIMEOUT_KEY));
    if (raw === 0 || raw === 60_000 || raw === 300_000) return raw;
  } catch {
    // Ignore
  }
  return 60_000; // Default 1 minute when user turns App Lock on
}

export function setAppLockTimeoutMs(ms: AppLockTimeoutOption): void {
  try {
    localStorage.setItem(LOCK_TIMEOUT_KEY, String(ms));
  } catch {
    // Ignore
  }
  window.dispatchEvent(new CustomEvent(APP_LOCK_EVENT));
}

export function hasAppLockPin(): boolean {
  try {
    return Boolean(localStorage.getItem(LOCK_PIN_HASH_KEY));
  } catch {
    return false;
  }
}

async function hashSecret(secret: string): Promise<string> {
  const salted = `oikko-lock-v1:${secret}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(salted);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Safe deterministic fallback if SubtleCrypto is unavailable
  let h = 5381;
  for (let i = 0; i < salted.length; i++) {
    h = (h * 33) ^ salted.charCodeAt(i);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export async function saveAppLockPin(pin: string): Promise<void> {
  const digest = await hashSecret(pin);
  try {
    localStorage.setItem(LOCK_PIN_HASH_KEY, digest);
  } catch {
    // Ignore
  }
}

export async function verifyAppLockPin(pin: string): Promise<boolean> {
  try {
    const stored = localStorage.getItem(LOCK_PIN_HASH_KEY);
    if (!stored) return false;
    const candidate = await hashSecret(pin);
    return candidate === stored;
  } catch {
    return false;
  }
}

export function setAppLockEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(LOCK_ENABLED_KEY, enabled ? 'true' : 'false');
    if (!enabled) {
      localStorage.removeItem(LOCK_PIN_HASH_KEY);
    }
  } catch {
    // Ignore
  }
  window.dispatchEvent(new CustomEvent(APP_LOCK_EVENT));
}

export async function isNativeBiometricAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await OikkoBiometric.isAvailable();
    return Boolean(res?.available);
  } catch {
    return false;
  }
}

export async function promptNativeBiometric(
  title = 'Unlock Oikko.me',
  subtitle = 'Use Fingerprint, Face, or Device PIN'
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  biometricInFlight = true;
  try {
    const res = await OikkoBiometric.authenticate({ title, subtitle });
    return Boolean(res?.verified);
  } catch {
    return false;
  } finally {
    biometricInFlight = false;
    lastBiometricFinishedAt = Date.now();
  }
}
