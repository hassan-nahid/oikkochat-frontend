import { useState } from 'react';
import { Forward, Search, Send, Users } from 'lucide-react';
import type { IConversation } from '../../types';
import UserAvatar from '../ui/UserAvatar';
import GlassModal from '../ui/GlassModal';

interface ForwardMessageModalProps {
  isOpen: boolean;
  darkMode?: boolean;
  previewText: string;
  conversations: IConversation[];
  onClose: () => void;
  onForward: (targetConversation: IConversation) => Promise<void>;
}

export default function ForwardMessageModal({
  isOpen,
  previewText,
  conversations,
  onClose,
  onForward,
}: ForwardMessageModalProps) {
  const [query, setQuery] = useState('');
  const [sendingId, setSendingId] = useState<string | null>(null);

  const filtered = conversations.filter((c) => {
    const title = c.type === 'group' ? c.name || 'Group' : c.otherUser?.name || 'User';
    return title.toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <GlassModal
      open={isOpen}
      onClose={onClose}
      title="Forward Message"
      subtitle={`“${previewText}”`}
      icon={<Forward className="h-5 w-5" />}
    >
      <div className="px-4 pb-1 pt-3.5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3.5 text-[#8895a1] focus-within:border-[var(--ac)]/40">
          <Search className="h-4 w-4 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats or groups…"
            autoFocus
            className="w-full bg-transparent py-2.5 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none"
          />
        </div>
      </div>

      <div className="max-h-[52vh] space-y-1 overflow-y-auto px-3 pb-4 pt-2">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#8895a1]">No matching conversations</p>
        ) : (
          filtered.map((conv) => {
            const isGroup = conv.type === 'group';
            const title = isGroup ? conv.name || 'Group' : conv.otherUser?.name || 'User';
            const avatar = isGroup ? conv.avatar : conv.otherUser?.picture;
            const isSending = sendingId === conv._id;

            return (
              <div
                key={conv._id}
                className="flex items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 transition hover:bg-white/[0.05]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {isGroup && !avatar ? (
                    <div
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--ac)]"
                      style={{ background: 'color-mix(in srgb, var(--ac) 12%, transparent)' }}
                    >
                      <Users className="h-4 w-4" />
                    </div>
                  ) : (
                    <UserAvatar
                      src={avatar}
                      name={title}
                      className="h-10 w-10"
                      textClassName="text-xs"
                    />
                  )}
                  <span className="truncate text-sm font-bold text-[#eef3f6]">{title}</span>
                </div>
                <button
                  type="button"
                  disabled={Boolean(sendingId)}
                  onClick={async () => {
                    setSendingId(conv._id);
                    try {
                      await onForward(conv);
                      onClose();
                    } finally {
                      setSendingId(null);
                    }
                  }}
                  className="oikko-btn-primary inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-50"
                >
                  <Send className="h-3 w-3" />
                  <span>{isSending ? 'Sending…' : 'Send'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </GlassModal>
  );
}
