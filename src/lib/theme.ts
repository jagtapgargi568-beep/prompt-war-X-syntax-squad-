/**
 * Theme constants, types, and DOM/localStorage helpers for Light / Dark / System mode.
 */

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'agent_trio_theme';
export const DEFAULT_THEME: ThemePreference = 'system';

export const THEME_CYCLE_ORDER: ThemePreference[] = ['system', 'light', 'dark'];

export const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

/** Centralized donut chart palettes for light and dark themes (single source of truth). */
export const DONUT_PALETTE: Record<ResolvedTheme, { track: string; slices: string[] }> =
  {
    light: {
      track: '#E7E5E4',
      slices: ['#EA580C', '#1C1917', '#FB923C', '#57534E', '#FDBA74', '#A8A29E'],
    },
    dark: {
      track: '#292524',
      slices: ['#FB923C', '#F5F5F4', '#EA580C', '#A8A29E', '#FDBA74', '#78716C'],
    },
  };

/** Type guard for valid ThemePreference strings. */
export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

/** Reads persisted theme preference safely from localStorage. */
export function readStoredTheme(): ThemePreference {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_THEME;
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(raw) ? raw : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** Persists theme preference safely to localStorage. */
export function writeStoredTheme(theme: ThemePreference): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

/** Resolves 'system' preference against matchMedia('(prefers-color-scheme: dark)'). */
export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Applies or removes the `.dark` class on <html> synchronously. */
export function applyThemeClass(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
}

/** Returns the next theme in the System -> Light -> Dark cycle. */
export function getNextTheme(current: ThemePreference): ThemePreference {
  const idx = THEME_CYCLE_ORDER.indexOf(current);
  return THEME_CYCLE_ORDER[(idx + 1) % THEME_CYCLE_ORDER.length];
}
