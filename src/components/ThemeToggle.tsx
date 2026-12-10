import { memo } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { THEME_LABELS, type ThemePreference } from '../lib/theme';
import { useTheme } from './ThemeProvider';

const THEME_ICON: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/** Compact header theme switcher cycling System -> Light -> Dark with zero layout shift. */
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
      className="inline-flex min-h-[38px] min-w-[100px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-400 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-zinc-800"
    >
      <Icon
        className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400"
        aria-hidden="true"
      />
      <span>{label}</span>
    </button>
  );
});

export default ThemeToggle;
