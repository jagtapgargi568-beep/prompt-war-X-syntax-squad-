import { memo } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { THEME_LABELS, type ThemePreference } from '../lib/theme';
import { useTheme } from './ThemeProvider';

const THEME_ICON: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/** Compact frosted-pill theme switcher cycling System -> Light -> Dark. */
export const ThemeToggle = memo(function ThemeToggle(): React.JSX.Element {
  const { theme, resolvedTheme, cycleTheme } = useTheme();
  const Icon = THEME_ICON[theme];
  const label = THEME_LABELS[theme];

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={`Theme: ${label} (active: ${resolvedTheme}). Switch theme`}
      title={`Theme: ${label} (${resolvedTheme})`}
      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-black/10 bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)] dark:border-white/15"
    >
      <Icon className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
});

export default ThemeToggle;
