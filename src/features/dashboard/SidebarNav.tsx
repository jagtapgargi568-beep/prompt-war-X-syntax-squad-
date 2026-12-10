import {
  Award,
  Calculator,
  CalendarClock,
  FileCode2,
  LayoutDashboard,
  Moon,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useTheme } from '../../components/ThemeProvider';
import type { EngineMode, NavSectionId } from '../pipeline/types';

interface SidebarNavProps {
  activeSection: NavSectionId;
  mobileOpen: boolean;
  engineMode: EngineMode;
  counts: {
    runSheet: number;
    volunteers: number;
    sponsors: number;
    estimatedRegistrations: number;
  };
  onSelectSection: (section: NavSectionId) => void;
  onCloseMobile: () => void;
}

interface NavItemConfig {
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string | number;
}

/** Persistent left sidebar navigation for FestFlow dashboard modules. */
export function SidebarNav({
  activeSection,
  mobileOpen,
  engineMode,
  counts,
  onSelectSection,
  onCloseMobile,
}: SidebarNavProps): React.JSX.Element {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const navItems: NavItemConfig[] = [
    { id: 'overview', label: 'Overview & Brief', icon: LayoutDashboard },
    {
      id: 'run_sheet',
      label: 'Run Sheet',
      icon: CalendarClock,
      badge: counts.runSheet,
    },
    { id: 'volunteers', label: 'Volunteers', icon: Users, badge: counts.volunteers },
    { id: 'sponsors', label: 'Sponsors', icon: Award, badge: counts.sponsors },
    {
      id: 'estimator',
      label: 'Estimator',
      icon: Calculator,
      badge: counts.estimatedRegistrations,
    },
    { id: 'prompts', label: 'Prompts & Export', icon: FileCode2 },
  ];

  const handleSelect = (id: NavSectionId): void => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between gap-2 px-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white dark:bg-indigo-500">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-display block text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
                FestFlow
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Campus Event OS
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-zinc-800 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="FestFlow workspace sections" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-zinc-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>

                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      active
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-zinc-800">
        <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-zinc-800/70">
          <span className="block font-semibold text-slate-700 dark:text-slate-200">
            {engineMode === 'demo_backup' ? 'Demo Mode Engine' : 'Live AI Pipeline'}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Stage 1 Planner → Stage 2 Coordinator
          </span>
        </div>

        <button
          type="button"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-pressed={isDark}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-indigo-400 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-zinc-800"
        >
          <span className="flex items-center gap-2">
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            )}
            {isDark ? 'Light Mode' : 'Night Mode'}
          </span>
          <span className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400">
            {isDark ? 'On' : 'Off'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 lg:block">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-64 bg-white dark:bg-zinc-900">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
