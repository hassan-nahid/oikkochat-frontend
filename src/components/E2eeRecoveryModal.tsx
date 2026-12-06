import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../config/api';
import {
  createEncryptedKeyBackup,
  initUserE2EE,
  restoreEncryptedKeyBackup,
} from '../lib/crypto/e2ee';
import { hapticTap } from '../lib/haptics';
import GlassModal from './ui/GlassModal';

interface E2eeRecoveryModalProps {
  isOpen: boolean;
  mode: 'backup' | 'restore';
  mandatory?: boolean;
  userId: string;
  existingBackup?: { ciphertext: string; iv: string; salt: string } | null;
  onClose: () => void;
  onSuccess?: () => void;
  onResetToNewPin?: () => void;
}

export default function E2eeRecoveryModal({
  isOpen,
  mode,
  mandatory = false,
  userId,
  existingBackup,
  onClose,
  onSuccess,
  onResetToNewPin,
}: E2eeRecoveryModalProps) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const trimmedPin = pin.trim();
  const isLengthValid = trimmedPin.length >= 6;
  const pinsMatch = mode === 'restore' || (isLengthValid && trimmedPin === confirmPin.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLengthValid) {
      toast.error('Please enter at least 6 digits or characters for your PIN');
      return;
    }

    if (mode === 'backup' && trimmedPin !== confirmPin.trim()) {
      toast.error('Both PINs must match');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'backup') {
        // Ensure a local key pair exists before backing up
        await initUserE2EE(userId);
        const backup = await createEncryptedKeyBackup(userId, trimmedPin);
        await api.put('/user/e2ee/backup', backup);
        hapticTap();
        toast.success('Chat PIN saved! Your messages & voice notes are protected.');
      } else {
        if (!existingBackup) {
          toast.error('No PIN backup found on this account');
          return;
        }
        await restoreEncryptedKeyBackup(userId, trimmedPin, existingBackup);
        hapticTap();
        toast.success('Messages & voice notes unlocked on this phone!');
      }
      setPin('');
      setConfirmPin('');
      setConfirmReset(false);
      onSuccess?.();
      onClose();
    } catch {
      toast.error(
        mode === 'restore'
          ? 'Wrong PIN — please try again'
          : 'Could not save PIN. Check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStartFresh = async () => {
    setLoading(true);
    try {
      const { publicKeyBase64 } = await initUserE2EE(userId);
      await api.put('/user/e2ee/public-key', { publicKey: publicKeyBase64 });
      setPin('');
      setConfirmPin('');
      setConfirmReset(false);
      onResetToNewPin?.();
    } catch {
      toast.error('Failed to reset encryption keys');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassModal
      open={isOpen}
      onClose={onClose}
      dismissible={!mandatory}
      title={mode === 'backup' ? 'Set Your Chat PIN' : 'Enter Your Chat PIN'}
      subtitle={
        mode === 'backup'
          ? 'Required once so messages & voice notes work on any phone'
          : 'Unlock your encrypted messages & voice notes on this device'
      }
      icon={mode === 'backup' ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div
          className="flex gap-2.5 rounded-2xl border border-[var(--ac)]/25 p-3.5 text-xs text-[#eef3f6]"
          style={{ background: 'color-mix(in srgb, var(--ac) 8%, transparent)' }}
        >
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ac)]" />
          <span className="leading-relaxed text-[#eef3f6]/90">
            {mode === 'backup' ? (
              <>
                Pick an easy-to-remember <strong>6-digit PIN</strong> (e.g. your birthday or favorite
                numbers). You&apos;ll need it if you reinstall Oikko.me or switch phones so you never
                lose messages or voice notes.
              </>
            ) : (
              <>
                Enter the <strong>Chat PIN</strong> you created earlier to unlock all your encrypted
                messages and voice notes on this phone.
              </>
            )}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="oikko-e2ee-pin" className="text-xs font-bold text-[#8895a1]">
              {mode === 'backup' ? 'Create 6-Digit PIN' : 'Your Chat PIN'}
            </label>
            <span
              className={`text-[11px] font-bold tabular-nums ${
                isLengthValid ? 'text-[var(--ac)]' : 'text-[#8895a1]'
              }`}
            >
              {trimmedPin.length}/6{trimmedPin.length >= 6 ? ' ✓' : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 focus-within:border-[var(--ac)]/55">
            <input
              id="oikko-e2ee-pin"
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="e.g. 123456"
              className="w-full bg-transparent py-3.5 font-mono text-base font-bold tracking-[0.2em] text-[#eef3f6] placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-[#8895a1]/70 outline-none"
              autoFocus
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
        </div>

        {mode === 'backup' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="oikko-e2ee-confirm-pin" className="text-xs font-bold text-[#8895a1]">
                Re-enter PIN to confirm
              </label>
              {confirmPin.length > 0 && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                    pinsMatch ? 'text-[var(--ac)]' : 'text-[#ff6b7d]'
                  }`}
                >
                  {pinsMatch ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Matches</span>
                    </>
                  ) : (
                    <span>Doesn&apos;t match yet</span>
                  )}
                </span>
              )}
            </div>
            <div className="flex items-center rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 focus-within:border-[var(--ac)]/55">
              <input
                id="oikko-e2ee-confirm-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="one-time-code"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Type the same PIN again"
                className="w-full bg-transparent py-3.5 font-mono text-base font-bold tracking-[0.2em] text-[#eef3f6] placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-[#8895a1]/70 outline-none"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          {!mandatory && (
            <button
              type="button"
              onClick={onClose}
              className="oikko-btn-ghost cursor-pointer rounded-2xl px-4 py-3 text-xs sm:py-2.5"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !isLengthValid || !pinsMatch}
            className={`oikko-btn-primary flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm disabled:opacity-45 ${
              mandatory ? 'w-full' : 'sm:py-2.5 sm:text-xs'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{mode === 'backup' ? 'Saving PIN…' : 'Unlocking…'}</span>
              </>
            ) : mode === 'backup' ? (
              <span>Save PIN &amp; Start Chatting</span>
            ) : (
              <span>Unlock Messages &amp; Voice</span>
            )}
          </button>
        </div>

        {/* Friendly escape hatch in case someone genuinely forgot their old PIN on a new phone */}
        {mode === 'restore' && onResetToNewPin && (
          <div className="border-t border-white/[0.08] pt-3 text-center">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="cursor-pointer text-xs font-semibold text-[#8895a1] hover:text-[#eef3f6] hover:underline"
              >
                Forgot your old PIN?
              </button>
            ) : (
              <div className="space-y-2.5 rounded-2xl border border-[#ffb86b]/30 bg-[#ffb86b]/10 p-3 text-left text-[11px] text-[#eef3f6]">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb86b]" />
                  <p className="leading-relaxed text-[#eef3f6]/90">
                    You can create a brand-new PIN to keep chatting right away. Old encrypted
                    messages from before won&apos;t unlock, but all new messages &amp; voice notes
                    will work normally.
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cursor-pointer rounded-xl bg-white/[0.08] px-3 py-1.5 font-bold text-[#eef3f6]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleStartFresh}
                    className="cursor-pointer rounded-xl bg-[#ffb86b] px-3 py-1.5 font-extrabold text-[#161006]"
                  >
                    Create New PIN Instead
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </form>
    </GlassModal>
  );
}
