/**
 * Subtle native-style haptic micro-vibrations for touch devices (Android APK / mobile PWA).
 * No-ops silently on desktop browsers or devices without Vibration API.
 */
export function hapticTap(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(8);
    } catch {
      // Ignore unsupported or blocked vibration
    }
  }
}

export function hapticMedium(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(16);
    } catch {
      // Ignore unsupported or blocked vibration
    }
  }
}
