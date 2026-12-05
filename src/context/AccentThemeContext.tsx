/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

export interface AccentTheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
}

export interface ChatWallpaper {
  id: string;
  name: string;
  style: CSSProperties;
  previewStyle: CSSProperties;
}

export const ACCENT_THEMES: AccentTheme[] = [
  { id: 'mint', name: 'Mint', primary: '#3dffb5', secondary: '#5b9dff' },
  { id: 'sky', name: 'Sky', primary: '#7cc4ff', secondary: '#a78bfa' },
  { id: 'sunset', name: 'Sunset', primary: '#ffb86b', secondary: '#ff6b7d' },
  { id: 'rose', name: 'Rose', primary: '#ff8fd0', secondary: '#a78bfa' },
  { id: 'ocean', name: 'Ocean', primary: '#38bdf8', secondary: '#2dd4bf' },
  { id: 'lavender', name: 'Lavender', primary: '#c084fc', secondary: '#818cf8' },
  { id: 'gold', name: 'Gold', primary: '#facc15', secondary: '#fb923c' },
  { id: 'crimson', name: 'Crimson', primary: '#fb7185', secondary: '#f43f5e' },
];

const WAVE_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60' viewBox='0 0 120 60'%3E%3Cpath d='M0 30 Q 30 10 60 30 T 120 30' fill='none' stroke='rgba(255,255,255,0.055)' stroke-width='1.2'/%3E%3Cpath d='M0 50 Q 30 30 60 50 T 120 50' fill='none' stroke='rgba(255,255,255,0.035)' stroke-width='1'/%3E%3C/svg%3E")`;

const HEX_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='98' viewBox='0 0 56 98'%3E%3Cpath d='M28 0L56 16.33V49L28 65.33L0 49V16.33L28 0ZM28 98L56 81.67V49L28 65.33L0 49V81.67L28 98Z' fill='none' stroke='rgba(255,255,255,0.04)' stroke-width='1'/%3E%3C/svg%3E")`;

export const CHAT_WALLPAPERS: ChatWallpaper[] = [
  {
    id: 'default',
    name: 'Obsidian',
    style: {
      backgroundColor: '#070b10',
      backgroundImage:
        'radial-gradient(70% 55% at 50% 0%, color-mix(in srgb, var(--ac) 14%, transparent), transparent 68%), radial-gradient(60% 50% at 85% 100%, color-mix(in srgb, var(--ac2) 12%, transparent), transparent 70%)',
    },
    previewStyle: {
      backgroundColor: '#070b10',
      backgroundImage:
        'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--ac) 32%, transparent), transparent 70%)',
    },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    style: {
      backgroundColor: '#061217',
      backgroundImage:
        'radial-gradient(65% 55% at 15% 15%, rgba(16,185,129,0.28), transparent 65%), radial-gradient(60% 50% at 85% 85%, rgba(59,130,246,0.26), transparent 65%), radial-gradient(45% 45% at 60% 35%, rgba(139,92,246,0.18), transparent 60%)',
    },
    previewStyle: {
      backgroundColor: '#061217',
      backgroundImage:
        'radial-gradient(circle at 20% 20%, rgba(16,185,129,0.6), transparent 60%), radial-gradient(circle at 80% 80%, rgba(59,130,246,0.55), transparent 60%)',
    },
  },
  {
    id: 'cosmos',
    name: 'Cosmos',
    style: {
      backgroundColor: '#080614',
      backgroundImage:
        'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px), radial-gradient(rgba(167,139,250,0.22) 1px, transparent 1px), radial-gradient(70% 55% at 50% 0%, rgba(109,40,217,0.34), transparent 70%), radial-gradient(50% 45% at 85% 95%, rgba(59,130,246,0.2), transparent 65%)',
      backgroundSize: '28px 28px, 44px 44px, 100% 100%, 100% 100%',
      backgroundPosition: '0 0, 14px 14px, 0 0, 0 0',
    },
    previewStyle: {
      backgroundColor: '#080614',
      backgroundImage:
        'radial-gradient(rgba(255,255,255,0.38) 1px, transparent 1px), radial-gradient(circle at 50% 0%, rgba(124,58,237,0.62), transparent 70%)',
      backgroundSize: '12px 12px, 100% 100%',
    },
  },
  {
    id: 'grid',
    name: 'Blueprint',
    style: {
      backgroundColor: '#070e18',
      backgroundImage:
        'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px), radial-gradient(65% 55% at 50% 100%, color-mix(in srgb, var(--ac) 20%, transparent), transparent 70%)',
      backgroundSize: '32px 32px, 32px 32px, 100% 100%',
    },
    previewStyle: {
      backgroundColor: '#070e18',
      backgroundImage:
        'linear-gradient(rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.14) 1px, transparent 1px)',
      backgroundSize: '12px 12px',
    },
  },
  {
    id: 'waves',
    name: 'Waves',
    style: {
      backgroundColor: '#061419',
      backgroundImage: `${WAVE_SVG}, radial-gradient(70% 55% at 80% 10%, rgba(45,212,191,0.24), transparent 65%), radial-gradient(60% 50% at 15% 90%, rgba(14,165,233,0.18), transparent 65%)`,
      backgroundSize: '120px 60px, 100% 100%, 100% 100%',
    },
    previewStyle: {
      backgroundColor: '#061419',
      backgroundImage: `${WAVE_SVG}, linear-gradient(135deg, rgba(45,212,191,0.35), rgba(7,16,24,0.95))`,
      backgroundSize: '60px 30px, 100% 100%',
    },
  },
  {
    id: 'dusk',
    name: 'Dusk',
    style: {
      backgroundColor: '#140912',
      backgroundImage:
        'radial-gradient(70% 55% at 15% 85%, rgba(251,146,60,0.3), transparent 65%), radial-gradient(60% 55% at 85% 15%, rgba(244,63,94,0.28), transparent 65%), radial-gradient(55% 55% at 50% 50%, rgba(124,58,237,0.18), transparent 70%)',
    },
    previewStyle: {
      backgroundColor: '#140912',
      backgroundImage:
        'linear-gradient(135deg, rgba(251,146,60,0.58), rgba(244,63,94,0.5), rgba(88,28,135,0.58))',
    },
  },
  {
    id: 'ocean',
    name: 'Deep Sea',
    style: {
      backgroundColor: '#04121c',
      backgroundImage:
        'radial-gradient(75% 60% at 20% 20%, rgba(14,165,233,0.32), transparent 65%), radial-gradient(65% 55% at 85% 90%, rgba(20,184,166,0.28), transparent 65%)',
    },
    previewStyle: {
      backgroundColor: '#04121c',
      backgroundImage:
        'linear-gradient(145deg, rgba(14,165,233,0.6), rgba(13,148,136,0.5))',
    },
  },
  {
    id: 'hex',
    name: 'Cipher Hex',
    style: {
      backgroundColor: '#081012',
      backgroundImage: `${HEX_SVG}, radial-gradient(65% 60% at 50% 45%, color-mix(in srgb, var(--ac) 18%, transparent), transparent 70%)`,
      backgroundSize: '56px 98px, 100% 100%',
    },
    previewStyle: {
      backgroundColor: '#081012',
      backgroundImage: `${HEX_SVG}, radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--ac) 32%, transparent), transparent 70%)`,
      backgroundSize: '28px 49px, 100% 100%',
    },
  },
];

interface PerChatAppearance {
  themeId?: string;
  wallpaperId?: string;
}

const GLOBAL_THEME_KEY = 'oikko_accent_theme';
const PER_CHAT_STORAGE_KEY = 'oikko_per_chat_themes_v1';

interface AccentThemeContextValue {
  themeIndex: number;
  theme: AccentTheme;
  setThemeIndex: (index: number) => void;
  getChatTheme: (chatId?: string | null) => AccentTheme;
  setChatTheme: (chatId: string, themeId: string) => void;
  getChatWallpaper: (chatId?: string | null) => ChatWallpaper;
  setChatWallpaper: (chatId: string, wallpaperId: string) => void;
  resetChatAppearance: (chatId: string) => void;
}

const AccentThemeContext = createContext<AccentThemeContextValue>({
  themeIndex: 0,
  theme: ACCENT_THEMES[0],
  setThemeIndex: () => {},
  getChatTheme: () => ACCENT_THEMES[0],
  setChatTheme: () => {},
  getChatWallpaper: () => CHAT_WALLPAPERS[0],
  setChatWallpaper: () => {},
  resetChatAppearance: () => {},
});

function readStoredThemeIndex(): number {
  try {
    const raw = localStorage.getItem(GLOBAL_THEME_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed < ACCENT_THEMES.length) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

function readStoredPerChatMap(): Record<string, PerChatAppearance> {
  try {
    const raw = localStorage.getItem(PER_CHAT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, PerChatAppearance>;
    }
  } catch {
    // ignore parse errors
  }
  return {};
}

function vibrateSubtle() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(8);
    } catch {
      // ignore vibration errors
    }
  }
}

export function AccentThemeProvider({ children }: { children: ReactNode }) {
  const [themeIndex, setThemeIndexState] = useState<number>(readStoredThemeIndex);
  const [perChatMap, setPerChatMap] =
    useState<Record<string, PerChatAppearance>>(readStoredPerChatMap);

  const theme = ACCENT_THEMES[themeIndex] ?? ACCENT_THEMES[0];

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--ac', theme.primary);
    root.setProperty('--ac2', theme.secondary);
    root.setProperty('--primary', theme.primary);
    root.setProperty('--ring', theme.primary);
  }, [theme]);

  const persistPerChatMap = (next: Record<string, PerChatAppearance>) => {
    try {
      localStorage.setItem(PER_CHAT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const setThemeIndex = (index: number) => {
    const safe = ((index % ACCENT_THEMES.length) + ACCENT_THEMES.length) % ACCENT_THEMES.length;
    setThemeIndexState(safe);
    try {
      localStorage.setItem(GLOBAL_THEME_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    vibrateSubtle();
  };

  const getChatTheme = useCallback(
    (chatId?: string | null): AccentTheme => {
      if (!chatId) return theme;
      const customId = perChatMap[chatId]?.themeId;
      if (!customId) return theme;
      return ACCENT_THEMES.find((t) => t.id === customId) ?? theme;
    },
    [perChatMap, theme]
  );

  const setChatTheme = useCallback((chatId: string, themeId: string) => {
    setPerChatMap((prev) => {
      const next = {
        ...prev,
        [chatId]: { ...prev[chatId], themeId },
      };
      persistPerChatMap(next);
      return next;
    });
    vibrateSubtle();
  }, []);

  const getChatWallpaper = useCallback(
    (chatId?: string | null): ChatWallpaper => {
      if (!chatId) return CHAT_WALLPAPERS[0];
      const customId = perChatMap[chatId]?.wallpaperId;
      if (!customId) return CHAT_WALLPAPERS[0];
      return CHAT_WALLPAPERS.find((w) => w.id === customId) ?? CHAT_WALLPAPERS[0];
    },
    [perChatMap]
  );

  const setChatWallpaper = useCallback((chatId: string, wallpaperId: string) => {
    setPerChatMap((prev) => {
      const next = {
        ...prev,
        [chatId]: { ...prev[chatId], wallpaperId },
      };
      persistPerChatMap(next);
      return next;
    });
    vibrateSubtle();
  }, []);

  const resetChatAppearance = useCallback((chatId: string) => {
    setPerChatMap((prev) => {
      const next = { ...prev };
      delete next[chatId];
      persistPerChatMap(next);
      return next;
    });
    vibrateSubtle();
  }, []);

  return (
    <AccentThemeContext.Provider
      value={{
        themeIndex,
        theme,
        setThemeIndex,
        getChatTheme,
        setChatTheme,
        getChatWallpaper,
        setChatWallpaper,
        resetChatAppearance,
      }}
    >
      {children}
    </AccentThemeContext.Provider>
  );
}

export function useAccentTheme() {
  return useContext(AccentThemeContext);
}
