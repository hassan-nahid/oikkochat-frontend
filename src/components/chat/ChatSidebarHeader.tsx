import { Bell, Lock, UserPlus, Users } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';

interface ChatSidebarHeaderProps {
  pendingRequestsCount: number;
  onGoHome: () => void;
  onOpenRequests: () => void;
  onCreateGroup: () => void;
  onAddFriends: () => void;
}

export default function ChatSidebarHeader({
  pendingRequestsCount,
  onGoHome,
  onOpenRequests,
  onCreateGroup,
  onAddFriends,
}: ChatSidebarHeaderProps) {
  return (
    <div className="flex items-center gap-2.5 px-5 pb-2.5 pt-5">
      <button
        type="button"
        onClick={onGoHome}
        className="cursor-pointer transition-transform hover:scale-105"
        aria-label="Go to home"
        title="Oikko.me Home"
      >
        <BrandLogo compact size="lg" />
      </button>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[21px] font-extrabold leading-tight tracking-[-0.03em] text-[#eef3f6]">
          Messages
        </h2>
        <p className="flex items-center gap-1 text-[12px] font-semibold text-[var(--ac)]">
          <Lock className="h-3 w-3 shrink-0" />
          <span className="truncate">End-to-end encrypted</span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onOpenRequests}
          aria-label="Friend requests"
          title="Friend requests"
          className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
        >
          <Bell className="h-4.5 w-4.5" />
          {pendingRequestsCount > 0 && (
            <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--ac)] px-1 text-[10px] font-extrabold text-[#03140d]">
              {pendingRequestsCount > 9 ? '9+' : pendingRequestsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onCreateGroup}
          aria-label="Create group"
          title="New group"
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
        >
          <Users className="h-4.5 w-4.5" />
        </button>

        <button
          type="button"
          onClick={onAddFriends}
          aria-label="Add friends"
          title="Add friends"
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6]"
        >
          <UserPlus className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
}
