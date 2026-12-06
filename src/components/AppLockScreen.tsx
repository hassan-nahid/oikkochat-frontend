import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Fingerprint, Lock } from 'lucide-react';
import { toast } from 'sonner';
import BrandLogo from './ui/BrandLogo';
import {
  hasAppLockPin,
  isNativeBiometricAvailable,
  promptNativeBiometric,
  verifyAppLockPin,
} from '../lib/appLock';
import { hapticMedium, hapticTap } from '../lib/haptics';

interface AppLockScreenProps {
  open: boolean;
  onUnlock: () => void;
}

export default function AppLockScreen({ open, onUnlock }: AppLockScreenProps) {
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(() => hasAppLockPin());
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const promptedRef = useRef(false);

  const handleBiometricUnlock = useCallback(async () => {
    setChecking(true);
    setError('');
    try {
      const ok = await promptNativeBiometric(
        'Unlock Oikko.me',
        'Verify with Fingerprint, Face, or Device PIN'
      );
      if (ok) {
        hapticTap();
        setPin('');
        onUnlock();
      }
    } finally {
      setChecking(false);
    }
  }, [onUnlock]);

  useEffect(() => {
    if (!open) {
      promptedRef.current = false;
      return;
    }

    let cancelled = false;
    const hasPin = hasAppLockPin();

    void isNativeBiometricAvailable().then((avail) => {
      if (cancelled) return;
      setPinConfigured(hasPin);
      setBiometricAvailable(avail);

      // Fail-safe: if user disabled phone lockscreen and has no App PIN, never lock them out
      if (!avail && !hasPin) {
        onUnlock();
        return;
      }

      if (avail && !promptedRef.current) {
        promptedRef.current = true;
        void handleBiometricUnlock();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, handleBiometricUnlock, onUnlock]);

  // Prevent Android hardware Back button from interacting with chats behind the lock screen
  useEffect(() => {
    if (!open) return;
    const onAndroidBack = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('oikko:android-back', onAndroidBack, true);
    return () => window.removeEventListener('oikko:android-back', onAndroidBack, true);
  }, [open]);

  if (!open) return null;

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin) return;
    setChecking(true);
    setError('');
    try {
      const ok = await verifyAppLockPin(pin);
      if (ok) {
        hapticTap();
        setPin('');
        onUnlock();
      } else {
        hapticMedium();
        setError('Incorrect App Lock PIN / password');
        toast.error('Incorrect App Lock PIN');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="oikko-safe-shell fixed inset-0 z-[95] flex flex-col items-center overflow-y-auto bg-[#05070a] px-4 py-6 text-[#eef3f6] sm:px-6">
      <div className="oikko-glass-strong my-auto w-full max-w-[380px] rounded-[28px] p-6 text-center sm:rounded-[30px] sm:p-7">
        <div className="flex flex-col items-center">
          <BrandLogo compact size="lg" />
          <div
            className="mt-4 grid h-12 w-12 place-items-center rounded-2xl text-[var(--ac)]"
            style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold tracking-[-0.03em] text-[#eef3f6]">
            Oikko.me is Locked
          </h2>
          <p className="mt-1 text-xs text-[#8895a1]">
            Verify your identity to access your private chats
          </p>
        </div>

        {biometricAvailable && (
          <button
            type="button"
            disabled={checking}
            onClick={() => void handleBiometricUnlock()}
            className="oikko-btn-primary mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm disabled:opacity-50"
          >
            <Fingerprint className="h-5 w-5" />
            <span>{checking ? 'Verifying…' : 'Unlock with Fingerprint / Lock'}</span>
          </button>
        )}

        {pinConfigured && (
          <form onSubmit={handlePinSubmit} className="mt-5 space-y-3 text-left">
            {biometricAvailable && (
              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8895a1]">
                  or use App PIN
                </span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>
            )}

            <div className="flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.05] px-3.5 focus-within:border-[var(--ac)]/50">
              <input
                type={showPin ? 'text' : 'password'}
                autoComplete="off"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter App Lock PIN / Password"
                className="w-full bg-transparent py-3 text-sm font-semibold text-[#eef3f6] placeholder:font-normal placeholder:text-[#8895a1]/70 outline-none"
                autoFocus={!biometricAvailable}
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && <p className="text-center text-xs font-semibold text-[#ff6b7d]">{error}</p>}

            <button
              type="submit"
              disabled={checking || !pin}
              className={`${
                biometricAvailable ? 'oikko-btn-ghost' : 'oikko-btn-primary'
              } flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm disabled:opacity-50`}
            >
              <span>Unlock</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
