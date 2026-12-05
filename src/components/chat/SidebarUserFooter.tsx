import { KeyRound, LogOut } from 'lucide-react';
import UserAvatar from '../ui/UserAvatar';

interface SidebarUserFooterProps {
  name?: string;
  picture?: string | null;
  e2eeReady?: boolean;
  onOpenProfile: () => void;
  onOpenKeys: () => void;
  onLogout: () => void;
}

export default function SidebarUserFooter({
  name,
  picture,
  e2eeReady = true,
  onOpenProfile,
  onOpenKeys,
  onLogout,
}: SidebarUserFooterProps) {
  return (
    <div className="flex items-center gap-1.5 border-t border-white/[0.08] px-4 py-2.5">
      <button
        type="button"
        onClick={onOpenProfile}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-2xl p-1.5 text-left transition hover:bg-white/[0.06]"
        title="Profile & theme settings"
      >
        <UserAvatar
          src={picture}
          name={name}
          className="h-9 w-9"
          textClassName="text-xs"
          isOnline
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight text-[#eef3f6]">
            {name || 'You'}
          </p>
          <p className="truncate text-[11px] font-medium text-[#8895a1]">
            {e2eeReady ? 'Keys on this device' : 'Setting up E2EE…'}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={onOpenKeys}
        aria-label="Encryption keys"
        title="Encryption keys & PIN backup"
        className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[var(--ac)]"
      >
        <KeyRound className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onLogout}
        aria-label="Logout"
        title="Sign out"
        className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-[#ff6b7d]/15 hover:text-[#ff6b7d]"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
