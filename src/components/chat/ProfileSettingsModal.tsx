import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Camera,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../config/api';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { setUser } from '../../store/slices/authSlice';
import UserAvatar from '../ui/UserAvatar';
import {
  isBrowserNotifEnabled,
  isSoundEnabled,
  playMessageSound,
  requestBrowserNotificationPermission,
  setBrowserNotifEnabled,
  setSoundEnabled,
  subscribeToWebPush,
} from '../../lib/notifications';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  darkMode?: boolean;
  onClose: () => void;
  onOpenE2eeBackup: () => void;
}

export default function ProfileSettingsModal({
  isOpen,
  darkMode = true,
  onClose,
  onOpenE2eeBackup,
}: ProfileSettingsModalProps) {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'notifications'>('profile');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Notification preferences
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [browserNotifOn, setBrowserNotifOn] = useState(() => isBrowserNotifEnabled());

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name is required');
      return;
    }

    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('phone', phone.trim());
      formData.append('address', address.trim());
      if (avatarFile) {
        formData.append('picture', avatarFile);
      }

      const res = await api.patch('/user/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const updated = res.data.data;
      localStorage.setItem('user', JSON.stringify(updated));
      dispatch(setUser(updated));
      setAvatarFile(null);
      toast.success('Profile updated');
      onClose();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(apiErr.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }

    setSavingPassword(true);
    try {
      if (oldPassword.trim()) {
        await api.post('/auth/change-password', { oldPassword, newPassword });
        toast.success('Password changed successfully');
      } else {
        await api.post('/auth/set-password', { password: newPassword });
        toast.success('Password set successfully');
      }
      setOldPassword('');
      setNewPassword('');
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(apiErr.response?.data?.message || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playMessageSound();
  };

  const handleToggleBrowserNotif = async () => {
    const next = !browserNotifOn;
    if (next) {
      const perm = await requestBrowserNotificationPermission();
      if (perm === 'denied') {
        toast.error('Notifications are blocked in your browser settings');
        return;
      }
      await subscribeToWebPush(api);
    }
    setBrowserNotifOn(next);
    setBrowserNotifEnabled(next);
    toast.success(next ? 'Push & browser notifications enabled' : 'Notifications muted');
  };

  const panelBg = darkMode
    ? 'bg-[#131720] border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200 text-zinc-900';
  const borderCol = darkMode ? 'border-zinc-800' : 'border-zinc-200';
  const inputBg = darkMode
    ? 'bg-[#0B0E14] border-zinc-700/80 text-zinc-100 placeholder-zinc-500'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400';
  const mutedText = darkMode ? 'text-zinc-400' : 'text-zinc-500';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl ${panelBg}`}
          >
            {/* Header */}
            <div className={`flex items-center justify-between border-b px-5 py-4 ${borderCol}`}>
              <h2 className="text-sm font-semibold">Profile & Settings</h2>
              <button
                type="button"
                onClick={onClose}
                className={`rounded-lg p-1.5 ${mutedText} hover:bg-zinc-800/60`}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Tabs */}
            <div className={`grid grid-cols-3 border-b px-4 pt-2 ${borderCol}`}>
              {(
                [
                  { id: 'profile', label: 'Profile', icon: User },
                  { id: 'security', label: 'Security', icon: Lock },
                  { id: 'notifications', label: 'Alerts', icon: Bell },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-500 text-emerald-500'
                        : `border-transparent ${mutedText} hover:text-zinc-200`
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {activeTab === 'profile' && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <UserAvatar
                        src={avatarPreview || user?.picture}
                        name={name || user?.name}
                        className="h-20 w-20"
                        textClassName="text-xl"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md hover:bg-emerald-500"
                        title="Change profile photo"
                      >
                        <Camera className="h-3.5 w-3.5" />
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarChange}
                      />
                    </div>
                    <p className={`mt-2 text-xs ${mutedText}`}>@{user?.username}</p>
                    {user?.username && (
                      <button
                        type="button"
                        onClick={() => {
                          const link = `${window.location.origin}/u/${user.username}`;
                          navigator.clipboard?.writeText(link);
                          toast.success('Profile invite link copied!');
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/20"
                      >
                        <Link2 className="h-3 w-3" />
                        <span>Copy my profile link</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Display Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Phone (optional)</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Location / Bio (optional)</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Dhaka, Bangladesh"
                      className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {savingProfile ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </form>
              )}

              {activeTab === 'security' && (
                <div className="space-y-5">
                  <div className={`rounded-xl border p-3.5 ${borderCol}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
                        <div>
                          <p className="text-xs font-semibold">E2EE Key Backup</p>
                          <p className={`text-[11px] ${mutedText}`}>
                            Back up or restore encrypted chats with a PIN
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenE2eeBackup();
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Manage</span>
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                    <p className="text-xs font-semibold">Change / Set Password</p>
                    <p className={`text-[11px] ${mutedText}`}>
                      Leave current password blank if you signed in with Google and want to set a
                      password for the first time.
                    </p>
                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="Current password (optional for Google accounts)"
                      className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      minLength={8}
                      required
                      className={`w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-emerald-500 ${inputBg}`}
                    />
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {savingPassword ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                      <span>Update Password</span>
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'notifications' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${borderCol}`}
                  >
                    <div className="flex items-center gap-3">
                      <Volume2 className="h-4.5 w-4.5 text-emerald-500" />
                      <div>
                        <p className="text-xs font-semibold">Message Sound</p>
                        <p className={`text-[11px] ${mutedText}`}>
                          Play a subtle chime when new messages arrive
                        </p>
                      </div>
                    </div>
                    <span
                      className={`h-5 w-9 rounded-full p-0.5 transition ${
                        soundOn ? 'bg-emerald-600' : 'bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                          soundOn ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleBrowserNotif}
                    className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${borderCol}`}
                  >
                    <div className="flex items-center gap-3">
                      <Bell className="h-4.5 w-4.5 text-emerald-500" />
                      <div>
                        <p className="text-xs font-semibold">Browser Notifications</p>
                        <p className={`text-[11px] ${mutedText}`}>
                          Show desktop/mobile alerts when tab is in background
                        </p>
                      </div>
                    </div>
                    <span
                      className={`h-5 w-9 rounded-full p-0.5 transition ${
                        browserNotifOn ? 'bg-emerald-600' : 'bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                          browserNotifOn ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
