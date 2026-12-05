import { Check } from 'lucide-react';
import { ACCENT_THEMES, useAccentTheme } from '../../context/AccentThemeContext';

export default function ChatThemePicker() {
  const { themeIndex, setThemeIndex } = useAccentTheme();

  return (
    <div className="flex items-center gap-2.5">
      {ACCENT_THEMES.map((t, idx) => {
        const active = idx === themeIndex;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setThemeIndex(idx)}
            aria-label={`${t.name} theme`}
            title={t.name}
            className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full border-2 transition-transform hover:scale-110 ${
              active ? 'scale-105 border-white shadow-md' : 'border-white/25'
            }`}
            style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})` }}
          >
            {active && <Check className="h-4 w-4 text-[#03140d]" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}
