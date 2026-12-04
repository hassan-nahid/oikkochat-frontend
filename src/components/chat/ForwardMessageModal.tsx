import { useState } from 'react';
import { Forward, Search, Send, Users, X } from 'lucide-react';
import type { IConversation } from '../../types';
import UserAvatar from '../ui/UserAvatar';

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
  darkMode = true,
  previewText,
  conversations,
  onClose,
  onForward,
}: ForwardMessageModalProps) {
  const [query, setQuery] = useState('');
  const [sendingId, setSendingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filtered = conversations.filter((c) => {
    const title = c.type === 'group' ? c.name || 'Group' : c.otherUser?.name || 'User';
    return title.toLowerCase().includes(query.trim().toLowerCase());
  });

  const panelBg = darkMode
    ? 'bg-[#131720] border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200 text-zinc-900';
  const borderCol = darkMode ? 'border-zinc-800' : 'border-zinc-200';
  const mutedText = darkMode ? 'text-zinc-400' : 'text-zinc-500';
  const inputBg = darkMode
    ? 'bg-[#0B0E14] border-zinc-700 text-zinc-100 placeholder-zinc-500'
    : 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder-zinc-400';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border shadow-2xl ${panelBg}`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-3.5 ${borderCol}`}>
          <div className="flex items-center gap-2">
            <Forward className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-semibold">Forward Message</h3>
          </div>
          <button type="button" onClick={onClose} className={`rounded-lg p-1 ${mutedText}`}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`border-b px-5 py-2.5 text-xs ${borderCol}`}>
          <p className={`truncate italic ${mutedText}`}>&ldquo;{previewText}&rdquo;</p>
        </div>

        <div className={`border-b px-4 py-3 ${borderCol}`}>
          <div className="relative">
            <Search className={`pointer-events-none absolute left-3 top-2.5 h-4 w-4 ${mutedText}`} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chats or groups..."
              autoFocus
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-500 ${inputBg}`}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {filtered.length === 0 ? (
            <p className={`py-8 text-center text-xs ${mutedText}`}>No matching conversations</p>
          ) : (
            filtered.map((conv) => {
              const isGroup = conv.type === 'group';
              const title = isGroup ? conv.name || 'Group' : conv.otherUser?.name || 'User';
              const avatar = isGroup ? conv.avatar : conv.otherUser?.picture;
              const isSending = sendingId === conv._id;

              return (
                <div
                  key={conv._id}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 ${borderCol}`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {isGroup && !avatar ? (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                        <Users className="h-4 w-4" />
                      </div>
                    ) : (
                      <UserAvatar src={avatar} name={title} className="h-9 w-9" textClassName="text-xs" />
                    )}
                    <span className="truncate text-sm font-medium">{title}</span>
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
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Send className="h-3 w-3" />
                    <span>{isSending ? 'Sending...' : 'Send'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
