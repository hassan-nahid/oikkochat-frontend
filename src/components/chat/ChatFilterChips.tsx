export type ChatFilterTab = 'all' | 'direct' | 'group' | 'unread';

interface ChatFilterChipsProps {
  active: ChatFilterTab;
  onChange: (tab: ChatFilterTab) => void;
  unreadCount?: number;
}

const TABS: Array<{ id: ChatFilterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'direct', label: 'Direct' },
  { id: 'group', label: 'Group' },
  { id: 'unread', label: 'Unread' },
];

export default function ChatFilterChips({
  active,
  onChange,
  unreadCount = 0,
}: ChatFilterChipsProps) {
  return (
    <div className="flex items-center gap-1.5 px-4 pb-2.5">
      {TABS.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
              isActive
                ? 'bg-white text-[#06130e]'
                : 'text-[#8895a1] hover:bg-white/[0.06] hover:text-[#eef3f6]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.id === 'unread' && unreadCount > 0 && !isActive && (
              <span className="ml-1.5 text-[11px] font-extrabold text-[var(--ac)]">
                {unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
