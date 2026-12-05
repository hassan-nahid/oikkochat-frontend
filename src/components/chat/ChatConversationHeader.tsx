import { ChevronLeft, Info, Phone, Search, Video } from 'lucide-react';
import UserAvatar from '../ui/UserAvatar';

interface ChatConversationHeaderProps {
  title: string;
  subtitle: string;
  avatar?: string | null;
  isOnline?: boolean;
  isGroup?: boolean;
  isEncrypted?: boolean;
  isTyping?: boolean;
  showInfoActive?: boolean;
  onBack: () => void;
  onToggleSearch: () => void;
  onStartAudioCall?: () => void;
  onStartVideoCall?: () => void;
  onToggleInfo: () => void;
}

export default function ChatConversationHeader({
  title,
  subtitle,
  avatar,
  isOnline = false,
  isGroup = false,
  isEncrypted = true,
  isTyping = false,
  showInfoActive = false,
  onBack,
  onToggleSearch,
  onStartAudioCall,
  onStartVideoCall,
  onToggleInfo,
}: ChatConversationHeaderProps) {
  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] px-3.5 py-3 sm:px-4.5">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to conversations"
        className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6] lg:hidden"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onToggleInfo}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
      >
        <UserAvatar
          src={avatar}
          name={title}
          className="h-11 w-11"
          textClassName="text-sm"
          isOnline={!isGroup && isOnline}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[16px] font-extrabold tracking-[-0.01em] text-[#eef3f6]">
              {title}
            </h3>
            {isEncrypted && (
              <span
                className="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[var(--ac)]"
                style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
              >
                E2EE
              </span>
            )}
          </div>
          <p
            className={`truncate text-[13px] ${
              isTyping ? 'font-semibold text-[var(--ac)]' : 'text-[#8895a1]'
            }`}
          >
            {isTyping ? 'typing…' : subtitle}
          </p>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={onToggleSearch}
          aria-label="Search in conversation"
          title="Search messages"
          className="hidden h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6] sm:grid"
        >
          <Search className="h-4.5 w-4.5" />
        </button>

        {!isGroup && onStartAudioCall && (
          <button
            type="button"
            onClick={onStartAudioCall}
            aria-label="Voice call"
            title="HD Voice call"
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[var(--ac)]"
          >
            <Phone className="h-4.5 w-4.5" />
          </button>
        )}

        {!isGroup && onStartVideoCall && (
          <button
            type="button"
            onClick={onStartVideoCall}
            aria-label="Video call"
            title="HD Video call"
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[var(--ac)]"
          >
            <Video className="h-4.5 w-4.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleInfo}
          aria-label="Conversation details"
          title="Details & safety code"
          className={`grid h-10 w-10 cursor-pointer place-items-center rounded-[14px] transition ${
            showInfoActive
              ? 'bg-white/[0.1] text-[var(--ac)]'
              : 'text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]'
          }`}
        >
          <Info className="h-4.5 w-4.5" />
        </button>
      </div>
    </header>
  );
}
