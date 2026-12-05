import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, MessageSquare, UserPlus, Users, Phone, Video, KeyRound, Settings, Home } from 'lucide-react';
import GlassModal from '../ui/GlassModal';

export interface PaletteChatItem {
  id: string;
  name: string;
  subtitle?: string;
  isGroup?: boolean;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  chats: PaletteChatItem[];
  onSelectChat: (id: string) => void;
  onAddFriends: () => void;
  onCreateGroup: () => void;
  onOpenKeys: () => void;
  onOpenProfile: () => void;
  onGoHome?: () => void;
  onStartAudioCall?: () => void;
  onStartVideoCall?: () => void;
}

interface PaletteEntry {
  id: string;
  label: string;
  hint: string;
  icon: 'chat' | 'group' | 'add' | 'newgroup' | 'audio' | 'video' | 'keys' | 'profile' | 'home';
  run: () => void;
}

export default function CommandPalette({
  open,
  onClose,
  chats,
  onSelectChat,
  onAddFriends,
  onCreateGroup,
  onOpenKeys,
  onOpenProfile,
  onGoHome,
  onStartAudioCall,
  onStartVideoCall,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const chatEntries: PaletteEntry[] = chats.map((c) => ({
      id: `chat-${c.id}`,
      label: c.name,
      hint: c.isGroup ? 'Group' : 'Chat',
      icon: c.isGroup ? 'group' : 'chat',
      run: () => onSelectChat(c.id),
    }));

    const actions: PaletteEntry[] = [
      { id: 'act-add', label: 'Add friends', hint: 'Action', icon: 'add', run: onAddFriends },
      { id: 'act-group', label: 'Create new group', hint: 'Action', icon: 'newgroup', run: onCreateGroup },
      ...(onStartAudioCall
        ? [{ id: 'act-audio', label: 'Start voice call', hint: 'Call', icon: 'audio' as const, run: onStartAudioCall }]
        : []),
      ...(onStartVideoCall
        ? [{ id: 'act-video', label: 'Start video call', hint: 'Call', icon: 'video' as const, run: onStartVideoCall }]
        : []),
      { id: 'act-keys', label: 'Encryption keys & PIN backup', hint: 'Security', icon: 'keys', run: onOpenKeys },
      { id: 'act-profile', label: 'Profile & theme settings', hint: 'Settings', icon: 'profile', run: onOpenProfile },
      ...(onGoHome
        ? [{ id: 'act-home', label: 'All conversations', hint: 'Go', icon: 'home' as const, run: onGoHome }]
        : []),
    ];

    const all = [...chatEntries, ...actions];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    );
  }, [
    chats,
    query,
    onSelectChat,
    onAddFriends,
    onCreateGroup,
    onStartAudioCall,
    onStartVideoCall,
    onOpenKeys,
    onOpenProfile,
    onGoHome,
  ]);

  const safeIndex = entries.length > 0 ? Math.min(activeIndex, entries.length - 1) : 0;

  const executeEntry = (entry: PaletteEntry) => {
    setQuery('');
    setActiveIndex(0);
    onClose();
    entry.run();
  };

  const renderIcon = (kind: PaletteEntry['icon']) => {
    switch (kind) {
      case 'group':
      case 'newgroup':
        return <Users className="h-4 w-4 text-[var(--ac)]" />;
      case 'add':
        return <UserPlus className="h-4 w-4 text-[var(--ac)]" />;
      case 'audio':
        return <Phone className="h-4 w-4 text-[var(--ac)]" />;
      case 'video':
        return <Video className="h-4 w-4 text-[var(--ac2)]" />;
      case 'keys':
        return <KeyRound className="h-4 w-4 text-[var(--wm)]" />;
      case 'profile':
        return <Settings className="h-4 w-4 text-[#8895a1]" />;
      case 'home':
        return <Home className="h-4 w-4 text-[#8895a1]" />;
      default:
        return <MessageSquare className="h-4 w-4 text-[var(--ac)]" />;
    }
  };

  return (
    <GlassModal
      open={open}
      onClose={() => {
        setQuery('');
        setActiveIndex(0);
        onClose();
      }}
      alignTop
      maxWidthClass="max-w-[520px]"
    >
      <div className="p-3.5 pb-2">
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3.5 text-[#8895a1]">
          <Search className="h-4 w-4 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  entries.length ? (prev - 1 + entries.length) % entries.length : 0
                );
              } else if (e.key === 'Enter' && entries[safeIndex]) {
                e.preventDefault();
                executeEntry(entries[safeIndex]);
              }
            }}
            placeholder="Jump to a chat or run an action…"
            className="w-full bg-transparent py-3 text-sm text-[#eef3f6] placeholder-[#8895a1] outline-none"
          />
          <kbd className="rounded-lg border border-white/[0.09] px-1.5 py-0.5 text-[11px] font-bold text-[#8895a1]">
            ESC
          </kbd>
        </div>
      </div>

      <div className="max-h-[52vh] overflow-y-auto px-3 pb-3.5 pt-1">
        {entries.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#8895a1]">
            No match. Try a contact name or “call”.
          </div>
        ) : (
          <div className="space-y-0.5">
            {entries.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => executeEntry(entry)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm transition ${
                  idx === safeIndex
                    ? 'bg-white/[0.09] text-[#eef3f6]'
                    : 'text-[#eef3f6]/85 hover:bg-white/[0.06]'
                }`}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/[0.05]">
                  {renderIcon(entry.icon)}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{entry.label}</span>
                <span className="text-xs font-medium text-[#8895a1]">{entry.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </GlassModal>
  );
}
