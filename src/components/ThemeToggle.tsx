import { memo } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { THEME_LABELS, type ThemePreference } from '../lib/theme';
import { useTheme } from './ThemeProvider';

const THEME_ICON: Record<ThemePreference, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

/** Compact header toggle cycling System -> Light -> Dark with zero layout shift. */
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
      className="inline-flex min-h-[38px] min-w-[100px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:border-stone-400 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:border-stone-600 dark:hover:bg-stone-800"
    >
      <Icon
        className="h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400"
        aria-hidden="true"
      />
      <span>{label}</span>
    </button>
  );
});

export default ThemeToggle;
