/**
 * Theme constants, types, and DOM/localStorage helpers for Shubh Utsav (Light / Dark / System).
 */

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'shubh_utsav_theme';
export const DEFAULT_THEME: ThemePreference = 'system';

export const THEME_CYCLE_ORDER: ThemePreference[] = ['system', 'light', 'dark'];

export const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

/** Centralized accent tokens used across Shubh Utsav charts and badges. */
export const FEST_PALETTE: Record<
  ResolvedTheme,
  { track: string; segments: string[] }
> = {
  light: {
    track: '#E2E8F0',
    segments: ['#4F46E5', '#0D9488', '#7C3AED', '#0284C7', '#D97706', '#64748B'],
  },
  dark: {
    track: '#1F2937',
    segments: ['#818CF8', '#2DD4BF', '#A78BFA', '#38BDF8', '#FBBF24', '#94A3B8'],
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
    // Ignore storage quota or private browsing errors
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

/** Applies or removes the `.dark` class on `<html>` synchronously. */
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
