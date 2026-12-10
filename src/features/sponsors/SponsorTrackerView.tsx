import { useMemo, useState } from 'react';
import { AlertTriangle, Award, Check, IndianRupee, Plus } from 'lucide-react';
import { computeSponsorMetrics } from '../../lib/fest-math';
import { checkSponsorAlerts } from '../../lib/validators';
import type { SponsorDeal, SponsorStatus, SponsorTier } from '../pipeline/types';

interface SponsorTrackerViewProps {
  sponsors: SponsorDeal[];
  budgetInr: number;
  onCycleStatus: (id: string) => void;
  onAddSponsor: (deal: Omit<SponsorDeal, 'id'>) => void;
}

const SPONSOR_STATUS_STYLE: Record<SponsorStatus, string> = {
  pledged:
    'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  confirmed:
    'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  paid: 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
};

/** Sponsor Tracker module with tier badges, INR totals, deliverables, and status cycling. */
export function SponsorTrackerView({
  sponsors,
  budgetInr,
  onCycleStatus,
  onAddSponsor,
}: SponsorTrackerViewProps): React.JSX.Element {
  const [statusFilter, setStatusFilter] = useState<'all' | SponsorStatus>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [tier, setTier] = useState<SponsorTier>('Gold');
  const [amountInr, setAmountInr] = useState(50000);
  const [deliverableText, setDeliverableText] = useState(
    'Stage Backdrop Logo, Booth Table, Social Shoutout'
  );
  const [poc, setPoc] = useState('Sponsorship Team');

  const metrics = useMemo(() => computeSponsorMetrics(sponsors), [sponsors]);
  const alerts = useMemo(() => checkSponsorAlerts(sponsors), [sponsors]);
  const visible = useMemo(
    () =>
      statusFilter === 'all'
        ? sponsors
        : sponsors.filter((s) => s.status === statusFilter),
    [sponsors, statusFilter]
  );

  const fundingPct = Math.min(
    100,
    Math.round((metrics.totalPipelineInr / Math.max(1, budgetInr)) * 100)
  );

  const handleCreate = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!name.trim()) return;
    const deliverables = deliverableText
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);
    onAddSponsor({
      name: name.trim(),
      tier,
      amountInr: Math.max(0, amountInr),
      deliverables: deliverables.length > 0 ? deliverables : ['Stage Mention'],
      status: 'pledged',
      pointOfContact: poc.trim() || 'Campus PR Lead',
    });
    setName('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Sponsor Tracker
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage brand deals, INR commitments, deliverables, and payment collections.
            Click status pills to advance deals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Sponsor
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Pipeline
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
            ₹{metrics.totalPipelineInr.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-indigo-700 dark:text-indigo-300">
            Covers {fundingPct}% of fest budget
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Secured (Confirmed + Paid)
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-teal-700 dark:text-teal-300">
            ₹{metrics.securedInr.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Collected: ₹{metrics.paidInr.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Deliverables Tracked
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
            {metrics.deliverableCount}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Across {sponsors.length} sponsor partner(s)
          </p>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          {alerts.map((a) => (
            <p
              key={a.id}
              className="flex items-center gap-2 text-xs font-medium text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {a.message}
            </p>
          ))}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-6"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="sp-name"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Sponsor Name
            </label>
            <input
              id="sp-name"
              required
              placeholder="e.g., CampusCloud Labs"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="sp-tier"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tier
            </label>
            <select
              id="sp-tier"
              value={tier}
              onChange={(e) => setTier(e.target.value as SponsorTier)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="Title">Title</option>
              <option value="Gold">Gold</option>
              <option value="Silver">Silver</option>
              <option value="Community">Community</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="sp-amt"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Amount (INR)
            </label>
            <input
              id="sp-amt"
              type="number"
              min={0}
              value={amountInr}
              onChange={(e) => setAmountInr(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="sp-poc"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Student PoC
            </label>
            <input
              id="sp-poc"
              value={poc}
              onChange={(e) => setPoc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="sm:col-span-5">
            <label
              htmlFor="sp-deliv"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Deliverables (comma-separated)
            </label>
            <input
              id="sp-deliv"
              value={deliverableText}
              onChange={(e) => setDeliverableText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              Save Deal
            </button>
          </div>
        </form>
      )}

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter sponsors by status"
      >
        {(['all', 'pledged', 'confirmed', 'paid'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
              statusFilter === st
                ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300 dark:hover:bg-zinc-800'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((s) => (
          <div
            key={s.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    {s.tier} Sponsor
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    PoC: {s.pointOfContact}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-slate-50">
                  {s.name}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-mono text-base font-bold text-slate-900 dark:text-slate-50">
                  <IndianRupee
                    className="h-4 w-4 text-teal-600 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  {s.amountInr.toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => onCycleStatus(s.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${SPONSOR_STATUS_STYLE[s.status]}`}
                >
                  {s.status}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {s.deliverables.map((d, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-slate-200"
                >
                  <Check
                    className="h-3 w-3 text-teal-600 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  {d}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
