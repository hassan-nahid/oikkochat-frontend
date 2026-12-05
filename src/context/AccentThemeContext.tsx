/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface AccentTheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
}

export const ACCENT_THEMES: AccentTheme[] = [
  { id: 'mint', name: 'Mint', primary: '#3dffb5', secondary: '#5b9dff' },
  { id: 'sky', name: 'Sky', primary: '#7cc4ff', secondary: '#a78bfa' },
  { id: 'amber', name: 'Sunset', primary: '#ffb86b', secondary: '#ff6b7d' },
  { id: 'rose', name: 'Rose', primary: '#ff8fd0', secondary: '#a78bfa' },
];

const STORAGE_KEY = 'oikko_accent_theme';

interface AccentThemeContextValue {
  themeIndex: number;
  theme: AccentTheme;
  setThemeIndex: (index: number) => void;
}

const AccentThemeContext = createContext<AccentThemeContextValue>({
  themeIndex: 0,
  theme: ACCENT_THEMES[0],
  setThemeIndex: () => {},
});

function readStoredThemeIndex(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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

export function AccentThemeProvider({ children }: { children: ReactNode }) {
  const [themeIndex, setThemeIndexState] = useState<number>(readStoredThemeIndex);

  const theme = ACCENT_THEMES[themeIndex] ?? ACCENT_THEMES[0];

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--ac', theme.primary);
    root.setProperty('--ac2', theme.secondary);
    root.setProperty('--primary', theme.primary);
    root.setProperty('--ring', theme.primary);
  }, [theme]);

  const setThemeIndex = (index: number) => {
    const safe = ((index % ACCENT_THEMES.length) + ACCENT_THEMES.length) % ACCENT_THEMES.length;
    setThemeIndexState(safe);
    try {
      localStorage.setItem(STORAGE_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {
        // ignore vibration errors
      }
    }
  };

  return (
    <AccentThemeContext.Provider value={{ themeIndex, theme, setThemeIndex }}>
      {children}
    </AccentThemeContext.Provider>
  );
}

export function useAccentTheme() {
  return useContext(AccentThemeContext);
}
