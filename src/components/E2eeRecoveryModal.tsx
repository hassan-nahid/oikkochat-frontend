import { useState } from 'react';
import { ShieldCheck, Lock, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import api from '../config/api';
import { createEncryptedKeyBackup, restoreEncryptedKeyBackup } from '../lib/crypto/e2ee';
import GlassModal from './ui/GlassModal';

interface E2eeRecoveryModalProps {
  isOpen: boolean;
  mode: 'backup' | 'restore';
  userId: string;
  existingBackup?: { ciphertext: string; iv: string; salt: string } | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function E2eeRecoveryModal({
  isOpen,
  mode,
  userId,
  existingBackup,
  onClose,
  onSuccess,
}: E2eeRecoveryModalProps) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 6) {
      toast.error('PIN must be at least 6 characters');
      return;
    }

    if (mode === 'backup' && pin !== confirmPin) {
      toast.error('PINs do not match');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'backup') {
        const backup = await createEncryptedKeyBackup(userId, pin);
        await api.put('/user/e2ee/backup', backup);
        toast.success('Encrypted key backup saved');
      } else {
        if (!existingBackup) {
          toast.error('No cloud backup found');
          return;
        }
        await restoreEncryptedKeyBackup(userId, pin, existingBackup);
        toast.success('Encryption keys restored on this device');
      }
      setPin('');
      setConfirmPin('');
      onSuccess?.();
      onClose();
    } catch {
      toast.error(mode === 'restore' ? 'Incorrect PIN or corrupted backup' : 'Failed to save key backup');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassModal
      open={isOpen}
      onClose={onClose}
      title={mode === 'backup' ? 'End-to-End Encrypted Backup' : 'Restore Encrypted Chats'}
      subtitle={
        mode === 'backup'
          ? 'Protect your private key with a 6+ digit PIN'
          : 'Enter your recovery PIN to unlock old messages'
      }
      icon={mode === 'backup' ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div
          className="flex gap-2.5 rounded-2xl border border-[var(--ac)]/20 p-3.5 text-xs text-[#eef3f6]"
          style={{ background: 'color-mix(in srgb, var(--ac) 7%, transparent)' }}
        >
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ac)]" />
          <span className="leading-relaxed text-[#eef3f6]/85">
            Your PIN never leaves this device. Keys are encrypted locally with PBKDF2 + AES-256-GCM
            before syncing.
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#8895a1]">Recovery PIN / Passphrase</label>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-3 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
            autoFocus
          />
        </div>

        {mode === 'backup' && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#8895a1]">Confirm PIN</label>
            <input
              type="password"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              placeholder="Re-enter PIN"
              className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-3 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="oikko-btn-ghost cursor-pointer rounded-2xl px-4 py-2.5 text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="oikko-btn-primary cursor-pointer rounded-2xl px-5 py-2.5 text-xs disabled:opacity-50"
          >
            {loading
              ? 'Processing…'
              : mode === 'backup'
                ? 'Save Encrypted Backup'
                : 'Restore Keys'}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
