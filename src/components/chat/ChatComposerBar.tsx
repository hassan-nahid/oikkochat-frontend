import { useRef, useState, type FormEvent } from 'react';
import { Paperclip, Send, Smile, X } from 'lucide-react';
import EmojiQuickPicker from './EmojiQuickPicker';
import VoiceRecorder from './VoiceRecorder';

interface ReplyBannerData {
  senderName: string;
  preview: string;
}

interface ChatComposerBarProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: (e: FormEvent) => void;
  onAttachClick: () => void;
  onSendVoice: (file: File, durationSec: number) => void;
  replyBanner?: ReplyBannerData | null;
  onClearReply?: () => void;
  editingBanner?: string | null;
  onCancelEdit?: () => void;
  disabled?: boolean;
  uploading?: boolean;
}

export default function ChatComposerBar({
  value,
  onChange,
  onSubmit,
  onAttachClick,
  onSendVoice,
  replyBanner,
  onClearReply,
  editingBanner,
  onCancelEdit,
  disabled = false,
  uploading = false,
}: ChatComposerBarProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasText = value.trim().length > 0;

  const handleEmojiSelect = (emoji: string) => {
    onChange(`${value}${emoji}`);
    setEmojiOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className="shrink-0 px-2.5 pb-[max(10px,env(safe-area-inset-bottom))] pt-1 sm:px-4 sm:pb-4">
      {/* Reply Banner */}
      {replyBanner && (
        <div className="mb-2 flex items-center gap-2.5 rounded-[14px] border-l-[3px] border-[var(--ac)] bg-white/[0.06] py-2 pl-3 pr-2 text-[13px]">
          <div className="min-w-0 flex-1 truncate">
            <span className="mr-2 font-bold text-[var(--ac)]">{replyBanner.senderName}</span>
            <span className="text-[#8895a1]">{replyBanner.preview}</span>
          </div>
          {onClearReply && (
            <button
              type="button"
              onClick={onClearReply}
              aria-label="Cancel reply"
              className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Edit Banner */}
      {editingBanner && (
        <div className="mb-2 flex items-center gap-2.5 rounded-[14px] border-l-[3px] border-[var(--ac2)] bg-white/[0.06] py-2 pl-3 pr-2 text-[13px]">
          <div className="min-w-0 flex-1 truncate">
            <span className="mr-2 font-bold text-[var(--ac2)]">Editing message</span>
            <span className="text-[#8895a1]">{editingBanner}</span>
          </div>
          {onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              aria-label="Cancel edit"
              className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Floating Glass Composer */}
      <form
        onSubmit={(e) => {
          setEmojiOpen(false);
          onSubmit(e);
        }}
        className="oikko-glass oikko-composer relative flex min-h-[60px] items-center gap-1 rounded-[26px] p-2 transition"
      >
        <EmojiQuickPicker open={emojiOpen && !isRecording} onSelect={handleEmojiSelect} />

        {!isRecording && (
          <>
            <button
              type="button"
              onClick={onAttachClick}
              disabled={disabled || uploading}
              aria-label="Attach file"
              title="Attach image, video, or file"
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] text-[#8895a1] transition hover:bg-white/[0.08] hover:text-[#eef3f6] disabled:opacity-40"
            >
              <Paperclip className="h-4.5 w-4.5" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              disabled={disabled}
              placeholder={editingBanner ? 'Update your message…' : 'Write an encrypted message…'}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent px-1.5 py-2.5 text-[15px] text-[#eef3f6] placeholder-[#8895a1] outline-none"
            />

            <button
              type="button"
              onClick={() => setEmojiOpen((v) => !v)}
              aria-label="Emoji picker"
              title="Insert emoji"
              className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[14px] transition ${
                emojiOpen
                  ? 'bg-white/[0.1] text-[var(--ac)]'
                  : 'text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]'
              }`}
            >
              <Smile className="h-4.5 w-4.5" />
            </button>
          </>
        )}

        {hasText || editingBanner ? (
          <button
            type="submit"
            disabled={disabled || uploading}
            aria-label="Send message"
            className="oikko-btn-primary grid h-[44px] w-[44px] shrink-0 cursor-pointer place-items-center rounded-[16px] active:scale-95 disabled:opacity-40"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        ) : (
          <VoiceRecorder
            onSendVoice={onSendVoice}
            onRecordingChange={setIsRecording}
            disabled={disabled || uploading}
          />
        )}
      </form>
    </div>
  );
}
