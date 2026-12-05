import { ChevronLeft, Info, Lock, Phone, Search, Video } from 'lucide-react';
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
    <header className="flex shrink-0 items-center gap-1.5 border-b border-white/[0.08] px-2 py-2.5 sm:gap-3 sm:px-4.5 sm:py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to conversations"
        className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6] sm:h-10 sm:w-10 sm:rounded-[14px] lg:hidden"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onToggleInfo}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left sm:gap-3"
      >
        <UserAvatar
          src={avatar}
          name={title}
          className="h-9 w-9 sm:h-11 sm:w-11"
          textClassName="text-xs sm:text-sm"
          isOnline={!isGroup && isOnline}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <h3 className="truncate text-[15px] font-extrabold leading-tight tracking-[-0.01em] text-[#eef3f6] sm:text-[16px]">
              {title}
            </h3>
            {isEncrypted && (
              <span
                className="hidden shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[var(--ac)] sm:inline-flex"
                style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
              >
                E2EE
              </span>
            )}
          </div>
          <p
            className={`flex items-center gap-1 truncate text-[12px] sm:text-[13px] ${
              isTyping ? 'font-semibold text-[var(--ac)]' : 'text-[#8895a1]'
            }`}
          >
            {isEncrypted && !isTyping && (
              <Lock className="h-2.5 w-2.5 shrink-0 text-[var(--ac)] sm:hidden" />
            )}
            <span className="truncate">{isTyping ? 'typing…' : subtitle}</span>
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
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[var(--ac)] sm:h-10 sm:w-10 sm:rounded-[14px]"
          >
            <Phone className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>
        )}

        {!isGroup && onStartVideoCall && (
          <button
            type="button"
            onClick={onStartVideoCall}
            aria-label="Video call"
            title="HD Video call"
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[var(--ac)] sm:h-10 sm:w-10 sm:rounded-[14px]"
          >
            <Video className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleInfo}
          aria-label="Conversation details"
          title="Details & safety code"
          className={`grid h-8 w-8 cursor-pointer place-items-center rounded-xl transition sm:h-10 sm:w-10 sm:rounded-[14px] ${
            showInfoActive
              ? 'bg-white/[0.1] text-[var(--ac)]'
              : 'text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]'
          }`}
        >
          <Info className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
        </button>
      </div>
    </header>
  );
}
