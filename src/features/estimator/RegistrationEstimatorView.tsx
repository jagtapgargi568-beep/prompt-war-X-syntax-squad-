import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  Ticket,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  assessCityBudget,
  CITY_BENCHMARKS,
  type CampusCityId,
} from '../../lib/city-benchmarks';
import { estimateRegistrations } from '../../lib/fest-math';
import { CATEGORY_LABELS } from '../pipeline/prompts';
import type { FestBrief, FestEventCategory } from '../pipeline/types';

interface RegistrationEstimatorViewProps {
  brief: FestBrief;
  currentVolunteersCount: number;
  onUpdateBrief: (next: FestBrief) => void;
}

const CATEGORIES: FestEventCategory[] = [
  'hackathon',
  'workshop',
  'tech_symposium',
  'cultural_fest',
];

const CITIES: CampusCityId[] = [
  'pune',
  'bengaluru',
  'mumbai',
  'delhi_ncr',
  'hyderabad',
];

/** Deterministic Registration Count Estimator & City Cost Benchmarking by event category and campus hub. */
export function RegistrationEstimatorView({
  brief,
  currentVolunteersCount,
  onUpdateBrief,
}: RegistrationEstimatorViewProps): React.JSX.Element {
  const [cityId, setCityId] = useState<CampusCityId>('pune');

  const estimate = useMemo(
    () =>
      estimateRegistrations({
        category: brief.category,
        campusReach: brief.campusReach,
        ticketPriceInr: brief.ticketPriceInr,
        teamSizeAvg: brief.teamSizeAvg,
        expectedFootfall: brief.expectedFootfall,
      }),
    [brief]
  );

  const cityAssessment = useMemo(
    () => assessCityBudget(cityId, brief),
    [cityId, brief]
  );
  const volunteerDelta = currentVolunteersCount - estimate.recommendedVolunteers;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Registration Estimator &amp; City Benchmarks
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Turnout projections plus grounded campus venue, catering, AV, and security
          cost baselines across Indian college cities.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-6">
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Event Category
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CATEGORIES.map((cat) => {
                const selected = brief.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onUpdateBrief({ ...brief, category: cat })}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-slate-300'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="est-city"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
            >
              <Building2
                className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
                aria-hidden="true"
              />
              Campus City Cost Benchmark
            </label>
            <select
              id="est-city"
              value={cityId}
              onChange={(e) => setCityId(e.target.value as CampusCityId)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              {CITIES.map((cid) => (
                <option key={cid} value={cid}>
                  {CITY_BENCHMARKS[cid].label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="est-reach"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Campus &amp; Social Reach
              </label>
              <input
                id="est-reach"
                type="number"
                min={50}
                step={100}
                value={brief.campusReach}
                onChange={(e) =>
                  onUpdateBrief({
                    ...brief,
                    campusReach: Math.max(50, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="est-ticket"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Pass / Ticket Price (₹0 = Free)
              </label>
              <input
                id="est-ticket"
                type="number"
                min={0}
                step={50}
                value={brief.ticketPriceInr}
                onChange={(e) =>
                  onUpdateBrief({
                    ...brief,
                    ticketPriceInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="est-team-size"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Avg Team Size (1 = Solo)
              </label>
              <input
                id="est-team-size"
                type="number"
                min={1}
                max={6}
                value={brief.teamSizeAvg}
                onChange={(e) =>
                  onUpdateBrief({
                    ...brief,
                    teamSizeAvg: Math.max(1, Math.min(6, Number(e.target.value) || 1)),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>

            <div>
              <label
                htmlFor="est-footfall"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Venue Seat Cap
              </label>
              <input
                id="est-footfall"
                type="number"
                min={20}
                step={20}
                value={brief.expectedFootfall}
                onChange={(e) =>
                  onUpdateBrief({
                    ...brief,
                    expectedFootfall: Math.max(20, Number(e.target.value) || 20),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                Est. Registrations
              </div>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-slate-50">
                {estimate.estimatedRegistrations}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                ~{estimate.conversionRatePct}% reach conversion ·{' '}
                {estimate.estimatedTeams} team(s)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Expected Check-Ins
              </div>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-slate-50">
                {estimate.expectedCheckIns}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {estimate.showUpRatePct}% historical show-up · Prep{' '}
                {estimate.foodAndSwagBuffer} swag kits
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Users
                  className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                  aria-hidden="true"
                />
                Recommended Volunteers
              </div>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
                {estimate.recommendedVolunteers}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Currently rostered: {currentVolunteersCount}{' '}
                {volunteerDelta < 0
                  ? `(Need ${Math.abs(volunteerDelta)} more)`
                  : '(Staffing covered)'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Calculator
                  className="h-4 w-4 text-teal-600 dark:text-teal-400"
                  aria-hidden="true"
                />
                Projected Ticket Revenue
              </div>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
                ₹{estimate.projectedTicketRevenueInr.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {brief.ticketPriceInr === 0
                  ? 'Free entry (sponsor-funded)'
                  : `@ ₹${brief.ticketPriceInr} per registrant`}
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {cityAssessment.city.label} — Cost Grounding
              </h3>
              <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Baseline: ₹{cityAssessment.estimatedBaselineInr.toLocaleString('en-IN')}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-zinc-950">
                <dt className="text-slate-500 dark:text-slate-400">
                  Auditorium / Labs
                </dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  ₹{cityAssessment.venueCostInr.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-zinc-950">
                <dt className="text-slate-500 dark:text-slate-400">Catering / Meals</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  ₹{cityAssessment.cateringCostInr.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-zinc-950">
                <dt className="text-slate-500 dark:text-slate-400">AV / Stage Rig</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  ₹{cityAssessment.avCostInr.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-zinc-950">
                <dt className="text-slate-500 dark:text-slate-400">Security Crew</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  ₹{cityAssessment.securityCostInr.toLocaleString('en-IN')}
                </dd>
              </div>
            </dl>

            {cityAssessment.isUnderfunded && (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Current budget (₹{brief.budgetInr.toLocaleString('en-IN')}) is ₹
                {cityAssessment.gapInr.toLocaleString('en-IN')} below{' '}
                {cityAssessment.city.label} baseline — close the gap via Sponsor deals.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
