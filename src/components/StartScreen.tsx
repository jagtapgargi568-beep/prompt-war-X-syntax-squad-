import { lazy, Suspense, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  FolderOpen,
  IndianRupee,
  Moon,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { SAMPLE_EVENTS } from '../engine/prompts';
import type { EngineMode, EventInput } from '../engine/types';
import type { SavedEventPlan } from '../utils/event-storage';
import { useTheme } from './ThemeProvider';

const ComparePlansModal = lazy(() => import('./ComparePlansModal'));

interface StartScreenProps {
  input: EventInput;
  engineMode: EngineMode;
  savedPlans: SavedEventPlan[];
  onChange: (next: EventInput) => void;
  onStart: () => void;
  onOpenSaved: (plan: SavedEventPlan) => void;
  onDeleteSaved: (id: string) => void;
}

/** Screen 1: Centered brief input form, sample chips, and saved plans history. */
export function StartScreen({
  input,
  engineMode,
  savedPlans,
  onChange,
  onStart,
  onOpenSaved,
  onDeleteSaved,
}: StartScreenProps): React.JSX.Element {
  const [compareOpen, setCompareOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const perGuest =
    input.guests > 0 && input.budget > 0 ? Math.round(input.budget / input.guests) : 0;

  return (
    <div className="mx-auto max-w-xl space-y-8 py-4 sm:py-10">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-orange-700 dark:text-orange-400">
          {engineMode === 'demo_backup'
            ? 'Demo Mode — Offline Sample Engine'
            : 'Live AI Mode — Server Key'}
        </p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-100 sm:text-4xl">
          Plan your event with three AI agents
        </h2>
        <p className="mt-3 text-base leading-relaxed text-stone-600 dark:text-stone-300">
          Enter your event details below. The Mastermind, Workhorse, and Devil&apos;s
          Advocate will build, audit, and refine your plan before you approve it.
        </p>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900 sm:p-8">
        <div className="mb-6">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-300">
              Try a sample event
            </span>
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-pressed={isDark}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-stone-300 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-800 transition hover:border-orange-500 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-orange-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:border-orange-400 dark:hover:bg-stone-700"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
              )}
              <span>{isDark ? 'Light Mode' : 'Night Mode'}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_EVENTS.map((preset) => {
              const isSelected = input.eventType === preset.input.eventType;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange(preset.input)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    isSelected
                      ? 'border-orange-600 bg-orange-50 text-orange-800 dark:border-orange-500 dark:bg-orange-950/50 dark:text-orange-200'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-stone-600 dark:hover:bg-stone-700'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            onStart();
          }}
        >
          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200"
              htmlFor="eventType"
            >
              Event type
            </label>
            <input
              id="eventType"
              type="text"
              value={input.eventType}
              onChange={(e) => onChange({ ...input, eventType: e.target.value })}
              placeholder="e.g., AI Hackathon & Demo Night"
              className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-900 placeholder:text-stone-500 focus:border-orange-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400 dark:focus:border-orange-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-stone-200"
                htmlFor="eventDate"
              >
                <Calendar
                  className="h-4 w-4 text-stone-600 dark:text-stone-300"
                  aria-hidden="true"
                />
                Date
              </label>
              <input
                id="eventDate"
                type="date"
                value={input.date}
                onChange={(e) => onChange({ ...input, date: e.target.value })}
                className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-900 focus:border-orange-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-orange-400"
              />
            </div>

            <div>
              <label
                className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-stone-200"
                htmlFor="guestCount"
              >
                <Users
                  className="h-4 w-4 text-stone-600 dark:text-stone-300"
                  aria-hidden="true"
                />
                Guests
              </label>
              <input
                id="guestCount"
                type="number"
                value={input.guests}
                onChange={(e) =>
                  onChange({ ...input, guests: Number(e.target.value) || 0 })
                }
                className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-900 focus:border-orange-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-orange-400"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                className="flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-stone-200"
                htmlFor="budgetAmount"
              >
                <IndianRupee
                  className="h-4 w-4 text-stone-600 dark:text-stone-300"
                  aria-hidden="true"
                />
                Budget (INR)
              </label>
              <span className="font-mono text-xs font-medium text-stone-600 dark:text-stone-300">
                ~₹{perGuest.toLocaleString('en-IN')} / guest
              </span>
            </div>
            <input
              id="budgetAmount"
              type="number"
              step={500}
              value={input.budget}
              onChange={(e) =>
                onChange({ ...input, budget: Number(e.target.value) || 0 })
              }
              className="min-h-[46px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-900 focus:border-orange-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-orange-400"
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-semibold text-stone-800 dark:text-stone-200"
              htmlFor="eventNotes"
            >
              Notes &amp; preferences{' '}
              <span className="font-normal text-stone-600 dark:text-stone-400">
                (optional)
              </span>
            </label>
            <textarea
              id="eventNotes"
              rows={2}
              value={input.notes}
              onChange={(e) => onChange({ ...input, notes: e.target.value })}
              placeholder="Dietary rules, indoor/outdoor venue, A/V needs..."
              className="w-full resize-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-500 focus:border-orange-600 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-400 dark:focus:border-orange-400"
            />
          </div>

          <button
            type="submit"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3.5 text-base font-bold text-white transition hover:bg-orange-700"
          >
            Plan my event
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
      </div>

      {savedPlans.length > 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-stone-800 dark:bg-stone-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-700 dark:text-stone-200">
                Saved Plans ({savedPlans.length})
              </h3>
              <span className="text-xs text-stone-600 dark:text-stone-400">
                Stored in this browser
              </span>
            </div>
            {savedPlans.length >= 2 && (
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 transition hover:border-orange-600 hover:text-orange-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:border-orange-400 dark:hover:text-orange-300"
              >
                <ArrowLeftRight
                  className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400"
                  aria-hidden="true"
                />
                Compare 2 plans
              </button>
            )}
          </div>

          <div className="space-y-3">
            {savedPlans.map((saved) => (
              <div
                key={saved.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-800 dark:bg-stone-950/70 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="truncate text-sm font-bold text-stone-900 dark:text-stone-100">
                      {saved.input.eventType}
                    </h4>
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 font-mono text-xs font-semibold text-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                      {saved.health.score}/100
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
                    {saved.input.date} • {saved.input.guests} guests • ₹
                    {saved.input.budget.toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSaved(saved)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-800 transition hover:border-orange-600 hover:text-orange-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:border-orange-400 dark:hover:text-orange-300"
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Open
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${saved.input.eventType}`}
                    onClick={() => onDeleteSaved(saved.id)}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-stone-600 transition hover:border-stone-300 hover:text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300 dark:hover:border-stone-600 dark:hover:text-stone-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {compareOpen && (
        <Suspense fallback={null}>
          <ComparePlansModal
            open={compareOpen}
            plans={savedPlans}
            onClose={() => setCompareOpen(false)}
            onOpenPlan={onOpenSaved}
          />
        </Suspense>
      )}
    </div>
  );
}
