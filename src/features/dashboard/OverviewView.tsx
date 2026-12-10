import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Play,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { computeSponsorMetrics, estimateRegistrations } from '../../lib/fest-math';
import { CATEGORY_LABELS, FEST_PRESETS } from '../pipeline/prompts';
import type {
  FestBrief,
  FestEventCategory,
  FestPlanState,
  NavSectionId,
  PermissionStatus,
  PipelineEvent,
  PipelineStageStatus,
} from '../pipeline/types';

interface OverviewViewProps {
  brief: FestBrief;
  planState: FestPlanState;
  plannerStatus: PipelineStageStatus;
  coordinatorStatus: PipelineStageStatus;
  events: PipelineEvent[];
  isRunning: boolean;
  onUpdateBrief: (next: FestBrief) => void;
  onRunPipeline: (briefOverride?: FestBrief) => void;
  onCyclePermission: (id: string) => void;
  onNavigate: (section: NavSectionId) => void;
}

const PERM_BADGE: Record<PermissionStatus, string> = {
  pending:
    'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  submitted:
    'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  approved:
    'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
};

function StagePill({
  label,
  subtitle,
  status,
}: {
  label: string;
  subtitle: string;
  status: PipelineStageStatus;
}): React.JSX.Element {
  return (
    <div
      className={`flex-1 rounded-xl border p-3.5 ${
        status === 'running'
          ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40'
          : status === 'done'
            ? 'border-teal-300 bg-teal-50/60 dark:border-teal-800 dark:bg-teal-950/30'
            : 'border-slate-200 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
          {label}
        </span>
        {status === 'running' ? (
          <Loader2
            className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400"
            aria-hidden="true"
          />
        ) : status === 'done' ? (
          <CheckCircle2
            className="h-4 w-4 text-teal-600 dark:text-teal-400"
            aria-hidden="true"
          />
        ) : null}
      </div>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{subtitle}</p>
    </div>
  );
}

/** Main Overview dashboard housing the brief composer, 2-stage pipeline monitor, KPIs, and campus permissions. */
export function OverviewView({
  brief,
  planState,
  plannerStatus,
  coordinatorStatus,
  events,
  isRunning,
  onUpdateBrief,
  onRunPipeline,
  onCyclePermission,
  onNavigate,
}: OverviewViewProps): React.JSX.Element {
  const est = estimateRegistrations({
    category: brief.category,
    campusReach: brief.campusReach,
    ticketPriceInr: brief.ticketPriceInr,
    teamSizeAvg: brief.teamSizeAvg,
    expectedFootfall: brief.expectedFootfall,
  });
  const sponsorMetrics = computeSponsorMetrics(planState.sponsors);
  const approvedPerms = planState.permissions.filter(
    (p) => p.status === 'approved'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Fest Control Center
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Configure your college fest brief and run the 2-stage AI workflow (Planner →
            Volunteer Coordinator).
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => onRunPipeline()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {isRunning ? 'Generating Plan...' : 'Generate 2-Stage Plan'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('estimator')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-500"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Ticket className="h-4 w-4" aria-hidden="true" />
            Est. Registrations
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
            {est.estimatedRegistrations}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            ~{est.expectedCheckIns} expected check-ins
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sponsors')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-teal-500"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
            <Award className="h-4 w-4" aria-hidden="true" />
            Sponsor Pipeline
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
            ₹{sponsorMetrics.totalPipelineInr.toLocaleString('en-IN')}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Secured: ₹{sponsorMetrics.securedInr.toLocaleString('en-IN')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('volunteers')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-500"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Users className="h-4 w-4" aria-hidden="true" />
            Student Shifts
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
            {planState.volunteerTeams.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Recommended: {est.recommendedVolunteers}+ volunteers
          </p>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Campus Approvals
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
            {approvedPerms}/{planState.permissions.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Dean / Venue / Security NOCs
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            2-Stage AI Pipeline
          </span>
          {planState.usedDemoFallback && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-slate-300">
              Demo Mode Backup Active
            </span>
          )}
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <StagePill
            label="1. Planner Agent"
            subtitle="Run sheet, campus permissions & sponsors"
            status={plannerStatus}
          />
          <ArrowRight
            className="hidden h-5 w-5 shrink-0 text-slate-400 sm:block"
            aria-hidden="true"
          />
          <StagePill
            label="2. Volunteer Coordinator"
            subtitle="Squad roles, venues & conflict-free shifts"
            status={coordinatorStatus}
          />
        </div>

        {events.length > 0 && (
          <div
            aria-live="polite"
            className="mt-4 max-h-36 space-y-1.5 overflow-y-auto rounded-xl bg-slate-50 p-3 font-mono text-xs dark:bg-zinc-950"
          >
            {events.map((ev, idx) => (
              <div key={idx} className="text-slate-700 dark:text-slate-300">
                <span className="text-slate-400">[{ev.time}]</span>{' '}
                <strong className="uppercase text-indigo-700 dark:text-indigo-400">
                  {ev.stage}
                </strong>
                : {ev.message}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onRunPipeline();
          }}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
              College Fest Brief
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {FEST_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onUpdateBrief(p.brief);
                    onRunPipeline(p.brief);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                    brief.festName === p.brief.festName
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fest-name"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Fest / Event Name
              </label>
              <input
                id="fest-name"
                value={brief.festName}
                onChange={(e) => onUpdateBrief({ ...brief, festName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="fest-college"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                College / Campus
              </label>
              <input
                id="fest-college"
                value={brief.collegeName}
                onChange={(e) =>
                  onUpdateBrief({ ...brief, collegeName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="fest-cat"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <select
                id="fest-cat"
                value={brief.category}
                onChange={(e) =>
                  onUpdateBrief({
                    ...brief,
                    category: e.target.value as FestEventCategory,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              >
                {(Object.keys(CATEGORY_LABELS) as FestEventCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="fest-date"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Event Date
              </label>
              <input
                id="fest-date"
                type="date"
                value={brief.date}
                onChange={(e) => onUpdateBrief({ ...brief, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="fest-budget"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Budget (INR ₹)
              </label>
              <input
                id="fest-budget"
                type="number"
                min={1000}
                step={5000}
                value={brief.budgetInr}
                onChange={(e) =>
                  onUpdateBrief({ ...brief, budgetInr: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="fest-venues"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Venues (comma-separated)
              </label>
              <input
                id="fest-venues"
                value={brief.venues.join(', ')}
                onChange={(e) =>
                  onUpdateBrief({
                    ...brief,
                    venues: e.target.value
                      .split(',')
                      .map((v) => v.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="fest-notes"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Permissions, Sponsor &amp; Logistics Notes
            </label>
            <textarea
              id="fest-notes"
              rows={2}
              value={brief.notes}
              onChange={(e) => onUpdateBrief({ ...brief, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-50">
              <ClipboardCheck
                className="h-4 w-4 text-teal-600 dark:text-teal-400"
                aria-hidden="true"
              />
              Campus Permissions &amp; NOCs
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Click status to update
            </span>
          </div>

          <div className="space-y-3">
            {planState.permissions.map((perm) => (
              <div
                key={perm.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {perm.authority}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {perm.requirement}
                    </p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Due: {perm.deadline}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCyclePermission(perm.id)}
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${PERM_BADGE[perm.status]}`}
                  >
                    {perm.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
