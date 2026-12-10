import { useMemo } from 'react';
import { computeBudgetMetrics } from '../../lib/utsav-math';
import type { BudgetCategory, EventBrief } from '../chat/types';

interface BudgetCalculatorPanelProps {
  brief: EventBrief;
  items: BudgetCategory[];
  onUpdateBrief: (next: Partial<EventBrief>) => void;
}

/** Interactive INR budget & per-plate catering calculator for family events. */
export function BudgetCalculatorPanel({
  brief,
  items,
  onUpdateBrief,
}: BudgetCalculatorPanelProps): React.JSX.Element {
  const metrics = useMemo(
    () =>
      computeBudgetMetrics(
        brief.budgetInr,
        brief.guests,
        brief.perPlateLimitInr,
        items
      ),
    [brief.budgetInr, brief.guests, brief.perPlateLimitInr, items]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label
            htmlFor="calc-budget"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Budget (₹)
          </label>
          <input
            id="calc-budget"
            type="number"
            min={5000}
            step={10000}
            value={brief.budgetInr}
            onChange={(e) =>
              onUpdateBrief({ budgetInr: Math.max(5000, Number(e.target.value) || 0) })
            }
            className="min-h-[40px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-2.5 text-sm font-semibold dark:border-white/10"
          />
        </div>
        <div>
          <label
            htmlFor="calc-guests"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Guests
          </label>
          <input
            id="calc-guests"
            type="number"
            min={10}
            step={10}
            value={brief.guests}
            onChange={(e) =>
              onUpdateBrief({ guests: Math.max(10, Number(e.target.value) || 10) })
            }
            className="min-h-[40px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-2.5 text-sm font-semibold dark:border-white/10"
          />
        </div>
        <div>
          <label
            htmlFor="calc-plate"
            className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]"
          >
            Per Plate (₹)
          </label>
          <input
            id="calc-plate"
            type="number"
            min={150}
            step={50}
            value={brief.perPlateLimitInr}
            onChange={(e) =>
              onUpdateBrief({
                perPlateLimitInr: Math.max(150, Number(e.target.value) || 150),
              })
            }
            className="min-h-[40px] w-full rounded-xl border border-black/10 bg-[var(--surface-2)] px-2.5 text-sm font-semibold dark:border-white/10"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--surface-2)] p-3.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[var(--text-muted)]">Catering Estimate</span>
          <span className="font-semibold">
            ₹{metrics.cateringTotalInr.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-[var(--text-muted)]">Total Allocated</span>
          <span
            className={`font-semibold ${
              metrics.isOverBudget ? 'text-rose-600 dark:text-rose-400' : ''
            }`}
          >
            ₹{metrics.totalAllocatedInr.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl border border-black/5 bg-[var(--surface-2)] p-3 dark:border-white/10"
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{cat.label}</span>
              <span>₹{cat.allocatedInr.toLocaleString('en-IN')}</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[var(--accent)]"
                style={{ width: `${Math.min(100, cat.percent)}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">{cat.notes}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
