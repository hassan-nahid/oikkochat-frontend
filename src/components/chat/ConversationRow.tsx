import { Users } from 'lucide-react';
import UserAvatar from '../ui/UserAvatar';

interface ConversationRowProps {
  name: string;
  avatar?: string | null;
  preview: string;
  timeLabel?: string;
  unreadCount?: number;
  isOnline?: boolean;
  isGroup?: boolean;
  isActive: boolean;
  isTyping?: boolean;
  onClick: () => void;
}

export default function ConversationRow({
  name,
  avatar,
  preview,
  timeLabel,
  unreadCount = 0,
  isOnline = false,
  isGroup = false,
  isActive,
  isTyping = false,
  onClick,
}: ConversationRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-3 rounded-[20px] p-3 text-left transition ${
        isActive ? 'oikko-row-active' : 'hover:bg-white/[0.045]'
      }`}
    >
      <div className="relative shrink-0">
        <UserAvatar
          src={avatar}
          name={name}
          className="h-[46px] w-[46px]"
          textClassName="text-sm"
          isOnline={!isGroup && isOnline}
        />
        {isGroup && (
          <span className="absolute -bottom-0.5 -right-0.5 grid h-4.5 w-4.5 place-items-center rounded-full border-2 border-[#0b1015] bg-[var(--ac2)] text-[#03140d]">
            <Users className="h-2.5 w-2.5" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold leading-snug text-[#eef3f6]">{name}</p>
        <p
          className={`truncate text-[13px] ${
            isTyping ? 'font-semibold text-[var(--ac)]' : 'text-[#8895a1]'
          }`}
        >
          {isTyping ? 'typing…' : preview}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1.5 text-[12px] text-[#8895a1]">
        {timeLabel && <span className="tabular-nums">{timeLabel}</span>}
        {unreadCount > 0 && (
          <span className="min-w-[21px] rounded-full bg-[var(--ac)] px-1.5 py-0.5 text-center text-[11px] font-extrabold leading-none text-[#03140d]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </div>
    </button>
  );
}
