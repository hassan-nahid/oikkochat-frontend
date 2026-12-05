import { Check, RotateCcw } from 'lucide-react';
import {
  ACCENT_THEMES,
  CHAT_WALLPAPERS,
  useAccentTheme,
} from '../../context/AccentThemeContext';

interface ChatThemePickerProps {
  /** When provided, changes apply ONLY to this specific conversation */
  chatId?: string | null;
  showWallpapers?: boolean;
}

export default function ChatThemePicker({
  chatId,
  showWallpapers = false,
}: ChatThemePickerProps) {
  const {
    themeIndex,
    setThemeIndex,
    getChatTheme,
    setChatTheme,
    getChatWallpaper,
    setChatWallpaper,
    resetChatAppearance,
  } = useAccentTheme();

  const activeTheme = chatId ? getChatTheme(chatId) : ACCENT_THEMES[themeIndex] ?? ACCENT_THEMES[0];
  const activeWallpaper = chatId ? getChatWallpaper(chatId) : CHAT_WALLPAPERS[0];

  return (
    <div className="space-y-4">
      {/* Accent Color Swatches */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-[#8895a1]">
            {chatId ? 'Bubble & accent color' : 'Default app accent'}
          </span>
          {chatId && (
            <button
              type="button"
              onClick={() => resetChatAppearance(chatId)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#8895a1] transition hover:text-[#eef3f6]"
              title="Reset this chat to default"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {ACCENT_THEMES.map((t, idx) => {
            const isActive = t.id === activeTheme.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (chatId) {
                    setChatTheme(chatId, t.id);
                  } else {
                    setThemeIndex(idx);
                  }
                }}
                aria-label={`${t.name} theme`}
                title={t.name}
                className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2 transition ${
                  isActive
                    ? 'border-white/40 bg-white/[0.08]'
                    : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className={`grid h-8 w-8 place-items-center rounded-full border-2 transition-transform group-hover:scale-110 ${
                    isActive ? 'scale-105 border-white shadow-md' : 'border-white/25'
                  }`}
                  style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})` }}
                >
                  {isActive && <Check className="h-3.5 w-3.5 text-[#03140d]" strokeWidth={3} />}
                </span>
                <span className="truncate text-[10px] font-semibold text-[#8895a1] group-hover:text-[#eef3f6]">
                  {t.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Per-Chat Background Wallpapers */}
      {showWallpapers && chatId && (
        <div>
          <p className="mb-2 text-xs font-bold text-[#8895a1]">Chat background</p>
          <div className="grid grid-cols-2 gap-2">
            {CHAT_WALLPAPERS.map((wp) => {
              const isActive = wp.id === activeWallpaper.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => setChatWallpaper(chatId, wp.id)}
                  className={`group relative flex h-16 cursor-pointer items-end overflow-hidden rounded-2xl border p-2 text-left transition ${
                    isActive
                      ? 'border-[var(--ac)] ring-1 ring-[var(--ac)]/50'
                      : 'border-white/[0.09] hover:border-white/25'
                  }`}
                  style={wp.previewStyle}
                >
                  <span className="relative z-10 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-[#eef3f6] backdrop-blur-xs">
                    {wp.name}
                  </span>
                  {isActive && (
                    <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[var(--ac)] text-[#03140d]">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-[#8895a1]/80">
            Applies only to this conversation.
          </p>
        </div>
      )}
    </div>
  );
}
