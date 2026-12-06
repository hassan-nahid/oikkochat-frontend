import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  Fingerprint,
  Gauge,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  User,
  Volume2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import api from '../../config/api';
import { useAppDispatch, useAppSelector } from '../../hooks/useRedux';
import { setUser } from '../../store/slices/authSlice';
import UserAvatar from '../ui/UserAvatar';
import GlassModal from '../ui/GlassModal';
import ChatThemePicker from './ChatThemePicker';
import {
  isBrowserNotifEnabled,
  isSoundEnabled,
  playMessageSound,
  requestBrowserNotificationPermission,
  setBrowserNotifEnabled,
  setSoundEnabled,
  subscribeToWebPush,
} from '../../lib/notifications';
import {
  getPerformancePreference,
  isLiteModeActive,
  setPerformancePreference,
  type PerformancePreference,
} from '../../lib/performanceMode';
import {
  getAppLockTimeoutMs,
  isAppLockEnabled,
  isNativeBiometricAvailable,
  promptNativeBiometric,
  saveAppLockPin,
  setAppLockEnabled,
  setAppLockTimeoutMs,
  type AppLockTimeoutOption,
} from '../../lib/appLock';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  darkMode?: boolean;
  onClose: () => void;
  onOpenE2eeBackup: () => void;
}

export default function ProfileSettingsModal({
  isOpen,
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
  const [perfPref, setPerfPref] = useState<PerformancePreference>(() => getPerformancePreference());
  const [liteActive, setLiteActive] = useState<boolean>(() => isLiteModeActive());

  // Optional App Lock preferences (OFF by default)
  const [appLockOn, setAppLockOn] = useState<boolean>(() => isAppLockEnabled());
  const [appLockTimeout, setAppLockTimeout] = useState<AppLockTimeoutOption>(() =>
    getAppLockTimeoutMs()
  );
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [settingUpLockPin, setSettingUpLockPin] = useState(false);
  const [newLockPin, setNewLockPin] = useState('');

  useEffect(() => {
    void isNativeBiometricAvailable().then(setBiometricSupported);
  }, []);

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

  const handleSelectPerfMode = (pref: PerformancePreference) => {
    const active = setPerformancePreference(pref);
    setPerfPref(pref);
    setLiteActive(active);
    toast.success(
      pref === 'auto'
        ? `Performance mode set to Auto (${active ? 'Lite active' : 'Full active'})`
        : pref === 'lite'
          ? 'Lite Mode enabled for lower RAM & smoother calls'
          : 'Full Glass & HD Mode enabled'
    );
  };

  const handleToggleAppLock = async () => {
    if (appLockOn) {
      setAppLockEnabled(false);
      setAppLockOn(false);
      setSettingUpLockPin(false);
      setNewLockPin('');
      toast.success('App Lock disabled');
      return;
    }

    if (biometricSupported) {
      const ok = await promptNativeBiometric(
        'Enable App Lock',
        'Verify with Fingerprint, Face, or Device PIN'
      );
      if (!ok) {
        toast.info('Verification cancelled');
        return;
      }
      setAppLockEnabled(true);
      setAppLockOn(true);
      toast.success('App Lock enabled (Fingerprint / Device Lock)');
      return;
    }

    setSettingUpLockPin(true);
  };

  const handleSaveCustomLockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newLockPin.length < 4) {
      toast.error('App Lock PIN must be at least 4 characters');
      return;
    }
    await saveAppLockPin(newLockPin);
    setAppLockEnabled(true);
    setAppLockOn(true);
    setSettingUpLockPin(false);
    setNewLockPin('');
    toast.success('App Lock enabled with PIN');
  };

  const handleChangeLockTimeout = (ms: AppLockTimeoutOption) => {
    setAppLockTimeoutMs(ms);
    setAppLockTimeout(ms);
  };

  return (
    <GlassModal
      open={isOpen}
      onClose={onClose}
      title="Profile & Settings"
      subtitle={`@${user?.username || ''}`}
      icon={<User className="h-5 w-5" />}
    >
      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-white/[0.08] px-5 py-2.5">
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
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-white text-[#06130e]'
                  : 'text-[#8895a1] hover:bg-white/[0.06] hover:text-[#eef3f6]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="max-h-[64vh] overflow-y-auto p-5">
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
                  className="oikko-btn-primary absolute bottom-0 right-0 grid h-7 w-7 cursor-pointer place-items-center rounded-full"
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
              {user?.username && (
                <button
                  type="button"
                  onClick={() => {
                    const publicOrigin = Capacitor.isNativePlatform()
                      ? 'https://oikkochat.vercel.app'
                      : window.location.origin;
                    const link = `${publicOrigin}/u/${user.username}`;
                    navigator.clipboard?.writeText(link);
                    toast.success('Profile invite link copied!');
                  }}
                  className="oikko-btn-ghost mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] text-[var(--ac)]"
                >
                  <Link2 className="h-3 w-3" />
                  <span>Copy my profile link</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#8895a1]">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-sm text-[#eef3f6] outline-none focus:border-[var(--ac)]/45"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#8895a1]">Phone (optional)</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
                className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#8895a1]">Location / Bio (optional)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Dhaka, Bangladesh"
                className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
              />
            </div>

            <div className="space-y-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
              <p className="text-xs font-bold text-[#8895a1]">Accent Theme</p>
              <ChatThemePicker />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="oikko-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm disabled:opacity-50"
            >
              {savingProfile ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{savingProfile ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </form>
        )}

        {activeTab === 'security' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--ac)]" />
                  <div>
                    <p className="text-xs font-bold text-[#eef3f6]">E2EE Key Backup</p>
                    <p className="text-[11px] text-[#8895a1]">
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
                  className="oikko-btn-ghost inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs text-[var(--ac)]"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Manage</span>
                </button>
              </div>
            </div>

            {/* Optional App Lock (Fingerprint / Device Lock / PIN — OFF by default) */}
            <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Fingerprint className="h-5 w-5 shrink-0 text-[var(--ac)]" />
                  <div>
                    <p className="text-xs font-bold text-[#eef3f6]">
                      App Lock{' '}
                      <span className="ml-1 text-[10px] font-semibold text-[#8895a1]">
                        (Optional)
                      </span>
                    </p>
                    <p className="text-[11px] text-[#8895a1]">
                      {biometricSupported
                        ? 'Require Fingerprint, Face, or Device PIN when opening Oikko.me'
                        : 'Require a quick PIN when opening Oikko.me'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleAppLock()}
                  aria-label="Toggle App Lock"
                  className={`h-5 w-9 shrink-0 cursor-pointer rounded-full p-0.5 transition ${
                    appLockOn ? 'bg-[var(--ac)]' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full transition-transform ${
                      appLockOn ? 'translate-x-4 bg-[#03140d]' : 'translate-x-0 bg-white'
                    }`}
                  />
                </button>
              </div>

              {settingUpLockPin && !appLockOn && (
                <form onSubmit={handleSaveCustomLockPin} className="flex items-center gap-2 pt-1">
                  <input
                    type="password"
                    value={newLockPin}
                    onChange={(e) => setNewLockPin(e.target.value)}
                    placeholder="Enter 4+ digit PIN or password"
                    className="min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-white/[0.05] px-3 py-2 text-xs text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/50"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="oikko-btn-primary cursor-pointer rounded-xl px-3.5 py-2 text-xs"
                  >
                    Enable
                  </button>
                </form>
              )}

              {appLockOn && (
                <div className="space-y-1.5 border-t border-white/[0.07] pt-3">
                  <p className="text-[11px] font-semibold text-[#8895a1]">Auto-lock after leaving</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { label: 'Immediately', ms: 0 },
                        { label: '1 min', ms: 60_000 },
                        { label: '5 min', ms: 300_000 },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.ms}
                        type="button"
                        onClick={() => handleChangeLockTimeout(opt.ms)}
                        className={`cursor-pointer rounded-xl py-1.5 text-[11px] font-bold transition ${
                          appLockTimeout === opt.ms
                            ? 'bg-[var(--ac)] text-[#03140d]'
                            : 'bg-white/[0.05] text-[#8895a1] hover:bg-white/[0.1] hover:text-[#eef3f6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <p className="text-xs font-bold text-[#eef3f6]">Change / Set Password</p>
              <p className="text-[11px] text-[#8895a1]">
                Leave current password blank if you signed in with Google and want to set a
                password for the first time.
              </p>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Current password (optional for Google accounts)"
                className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                minLength={8}
                required
                className="w-full rounded-2xl border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none focus:border-[var(--ac)]/45"
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="oikko-btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm disabled:opacity-50"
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
              className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left transition hover:bg-white/[0.06]"
            >
              <div className="flex items-center gap-3">
                <Volume2 className="h-4.5 w-4.5 text-[var(--ac)]" />
                <div>
                  <p className="text-xs font-bold text-[#eef3f6]">Message Sound</p>
                  <p className="text-[11px] text-[#8895a1]">
                    Play a subtle chime when new messages arrive
                  </p>
                </div>
              </div>
              <span
                className={`h-5 w-9 rounded-full p-0.5 transition ${
                  soundOn ? 'bg-[var(--ac)]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full transition-transform ${
                    soundOn ? 'translate-x-4 bg-[#03140d]' : 'translate-x-0 bg-white'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleBrowserNotif}
              className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left transition hover:bg-white/[0.06]"
            >
              <div className="flex items-center gap-3">
                <Bell className="h-4.5 w-4.5 text-[var(--ac)]" />
                <div>
                  <p className="text-xs font-bold text-[#eef3f6]">Browser Notifications</p>
                  <p className="text-[11px] text-[#8895a1]">
                    Show desktop/mobile alerts when tab is in background
                  </p>
                </div>
              </div>
              <span
                className={`h-5 w-9 rounded-full p-0.5 transition ${
                  browserNotifOn ? 'bg-[var(--ac)]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full transition-transform ${
                    browserNotifOn ? 'translate-x-4 bg-[#03140d]' : 'translate-x-0 bg-white'
                  }`}
                />
              </span>
            </button>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Gauge className="h-4.5 w-4.5 shrink-0 text-[var(--ac)]" />
                  <div>
                    <p className="text-xs font-bold text-[#eef3f6]">
                      Performance Mode{' '}
                      <span className="ml-1 rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold text-[var(--ac)]">
                        {liteActive ? 'Lite' : 'Full'}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#8895a1]">
                      Auto reduces blur &amp; video load on 2GB–3GB RAM phones only
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {(['auto', 'lite', 'full'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleSelectPerfMode(option)}
                    className={`cursor-pointer rounded-xl py-2 text-xs font-bold capitalize transition ${
                      perfPref === option
                        ? 'bg-[var(--ac)] text-[#03140d]'
                        : 'bg-white/[0.05] text-[#8895a1] hover:bg-white/[0.1] hover:text-[#eef3f6]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </GlassModal>
  );
}
