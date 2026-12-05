import { Copy, Edit3, Forward, Pin, Reply, Trash2, X } from 'lucide-react';

const QUICK_REACTIONS = ['❤️', '👍', '😂', '🔥', '🙏'];

interface HoverReactionBarProps {
  isOutgoing: boolean;
  canEdit: boolean;
  isPinned: boolean;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onEdit: () => void;
  onPin: () => void;
  onForward: () => void;
  onDelete: () => void;
}

export function HoverReactionBar({
  isOutgoing,
  canEdit,
  isPinned,
  onReact,
  onReply,
  onEdit,
  onPin,
  onForward,
  onDelete,
}: HoverReactionBarProps) {
  return (
    <div
      className={`absolute -top-10 z-20 hidden items-center gap-0.5 rounded-full border border-white/[0.1] bg-[#121a21]/95 p-1 shadow-xl backdrop-blur-xl group-hover:flex ${
        isOutgoing ? 'right-1' : 'left-1'
      }`}
    >
      {QUICK_REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReact(emoji);
          }}
          className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-sm transition hover:scale-120 hover:bg-white/[0.1]"
        >
          {emoji}
        </button>
      ))}
      <span className="mx-0.5 h-4 w-px bg-white/[0.1]" />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onReply();
        }}
        title="Reply"
        className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[#8895a1] transition hover:bg-white/[0.1] hover:text-[#eef3f6]"
      >
        <Reply className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onForward();
        }}
        title="Forward"
        className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[#8895a1] transition hover:bg-white/[0.1] hover:text-[#eef3f6]"
      >
        <Forward className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPin();
        }}
        title={isPinned ? 'Unpin' : 'Pin'}
        className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full transition hover:bg-white/[0.1] ${
          isPinned ? 'text-[var(--ac)]' : 'text-[#8895a1] hover:text-[#eef3f6]'
        }`}
      >
        <Pin className="h-3.5 w-3.5" />
      </button>
      {canEdit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          title="Edit"
          className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[#8895a1] transition hover:bg-white/[0.1] hover:text-[#eef3f6]"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        title="Delete"
        className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[#8895a1] transition hover:bg-[#ff6b7d]/15 hover:text-[#ff6b7d]"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface MobileMessageActionSheetProps {
  open: boolean;
  previewText: string;
  canEdit: boolean;
  canDeleteForEveryone: boolean;
  isPinned: boolean;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onCopy?: () => void;
  onEdit: () => void;
  onPin: () => void;
  onForward: () => void;
  onDeleteForMe: () => void;
  onDeleteForEveryone: () => void;
}

export function MobileMessageActionSheet({
  open,
  previewText,
  canEdit,
  canDeleteForEveryone,
  isPinned,
  onClose,
  onReact,
  onReply,
  onCopy,
  onEdit,
  onPin,
  onForward,
  onDeleteForMe,
  onDeleteForEveryone,
}: MobileMessageActionSheetProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="animate-oikko-fade fixed inset-0 z-50 flex items-end justify-center bg-[#020507]/70 p-3 backdrop-blur-md"
    >
      <div className="oikko-glass-strong animate-oikko-pop w-full max-w-md rounded-[28px] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <p className="truncate text-xs font-medium text-[#8895a1]">{previewText}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close actions"
            className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl text-[#8895a1] hover:bg-white/[0.08] hover:text-[#eef3f6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Reactions */}
        <div className="mb-3 flex items-center justify-around rounded-2xl bg-white/[0.05] py-2">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onReact(emoji);
                onClose();
              }}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-xl transition active:scale-125 hover:bg-white/[0.1]"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Actions List */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onReply();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#eef3f6] hover:bg-white/[0.07]"
          >
            <Reply className="h-4 w-4 text-[var(--ac)]" />
            Reply
          </button>

          {onCopy && (
            <button
              type="button"
              onClick={() => {
                onCopy();
                onClose();
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#eef3f6] hover:bg-white/[0.07]"
            >
              <Copy className="h-4 w-4 text-[#8895a1]" />
              Copy text
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onForward();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#eef3f6] hover:bg-white/[0.07]"
          >
            <Forward className="h-4 w-4 text-[var(--ac2)]" />
            Forward
          </button>

          <button
            type="button"
            onClick={() => {
              onPin();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#eef3f6] hover:bg-white/[0.07]"
          >
            <Pin className="h-4 w-4 text-[var(--wm)]" />
            {isPinned ? 'Unpin message' : 'Pin message'}
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={() => {
                onEdit();
                onClose();
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#eef3f6] hover:bg-white/[0.07]"
            >
              <Edit3 className="h-4 w-4 text-[var(--ac)]" />
              Edit message
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onDeleteForMe();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#ff6b7d] hover:bg-[#ff6b7d]/10"
          >
            <Trash2 className="h-4 w-4" />
            Delete for me
          </button>

          {canDeleteForEveryone && (
            <button
              type="button"
              onClick={() => {
                onDeleteForEveryone();
                onClose();
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-[#ff6b7d] hover:bg-[#ff6b7d]/10"
            >
              <Trash2 className="h-4 w-4" />
              Delete for everyone
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
