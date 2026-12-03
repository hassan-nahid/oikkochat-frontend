import { useState } from 'react';
import { ShieldCheck, Lock, KeyRound, X } from 'lucide-react';
import { toast } from 'sonner';
import api from '../config/api';
import { createEncryptedKeyBackup, restoreEncryptedKeyBackup } from '../lib/crypto/e2ee';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#131720] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              {mode === 'backup' ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-sm font-semibold">
                {mode === 'backup' ? 'End-to-End Encrypted Backup' : 'Restore Encrypted Chats'}
              </h3>
              <p className="text-xs text-zinc-400">
                {mode === 'backup'
                  ? 'Protect your private key with a 6+ digit PIN'
                  : 'Enter your recovery PIN to unlock old messages'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-zinc-300 flex gap-2.5">
            <Lock className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Your PIN never leaves this device. Keys are encrypted locally with PBKDF2 + AES-256-GCM before syncing.
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Recovery PIN / Passphrase</label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-zinc-700 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
              autoFocus
            />
          </div>

          {mode === 'backup' && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Confirm PIN</label>
              <input
                type="password"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Re-enter PIN"
                className="w-full rounded-xl border border-zinc-700 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {loading ? 'Processing...' : mode === 'backup' ? 'Save Encrypted Backup' : 'Restore Keys'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
