import { useState } from 'react';
import { X } from 'lucide-react';
import { BudgetCalculatorPanel } from '../budget/BudgetCalculatorPanel';
import type { EventBrief, GuestEntry, InviteConfig, UtsavPlan } from '../chat/types';
import { GuestListPanel } from '../guests/GuestListPanel';
import { InviteGeneratorPanel } from '../invites/InviteGeneratorPanel';

type PlanTabId = 'overview' | 'guests' | 'budget' | 'invite';

interface PlanSidePanelProps {
  plan: UtsavPlan;
  guests: GuestEntry[];
  invite: InviteConfig;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onUpdateBrief: (next: Partial<EventBrief>) => void;
  onChangeGuests: React.Dispatch<React.SetStateAction<GuestEntry[]>>;
  onChangeInvite: React.Dispatch<React.SetStateAction<InviteConfig>>;
}

const TABS: Array<{ id: PlanTabId; label: string }> = [
  { id: 'overview', label: 'Plan' },
  { id: 'guests', label: 'Guests' },
  { id: 'budget', label: 'Budget' },
  { id: 'invite', label: 'Invite' },
];

/** Synchronized plan side panel (desktop) and slide-up sheet (mobile) with Overview, Guests, Budget, and Invite tabs. */
export function PlanSidePanel({
  plan,
  guests,
  invite,
  isOpenMobile,
  onCloseMobile,
  onUpdateBrief,
  onChangeGuests,
  onChangeInvite,
}: PlanSidePanelProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<PlanTabId>('overview');

  const panelInner = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-black/5 px-5 py-3.5 dark:border-white/10">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{plan.brief.title}</h2>
          <p className="text-xs text-[var(--text-muted)]">
            {plan.brief.city} · {plan.brief.date} · {plan.brief.guests} guests
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close plan panel"
          className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10 lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Celebration plan sections"
        className="grid grid-cols-4 gap-1 border-b border-black/5 p-2 dark:border-white/10"
      >
        {TABS.map((t) => {
          const selected = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[36px] rounded-xl text-xs font-semibold transition ${
                selected
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <p className="rounded-2xl bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed">
              {plan.summary}
            </p>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Ritual &amp; Event Timeline
              </h3>
              <ol className="space-y-2.5">
                {plan.timeline.map((slot) => (
                  <li
                    key={slot.id}
                    className="rounded-2xl border border-black/5 bg-[var(--surface-2)] p-3 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{slot.title}</span>
                      <span className="text-[var(--accent)]">{slot.time}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {slot.owner} — {slot.notes}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Menu Highlights ({plan.brief.dietaryStyle})
              </h3>
              <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-muted)]">
                {plan.menuIdeas.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Family Checklist
              </h3>
              <ul className="space-y-1.5 text-xs">
                {plan.checklist.map((task, idx) => (
                  <li key={idx} className="rounded-xl bg-[var(--surface-2)] px-3 py-2">
                    {task}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'guests' && (
          <GuestListPanel guests={guests} onChangeGuests={onChangeGuests} />
        )}

        {activeTab === 'budget' && (
          <BudgetCalculatorPanel
            brief={plan.brief}
            items={plan.budgetBreakdown}
            onUpdateBrief={onUpdateBrief}
          />
        )}

        {activeTab === 'invite' && (
          <InviteGeneratorPanel invite={invite} onChangeInvite={onChangeInvite} />
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="apple-card hidden h-[calc(100vh-11rem)] min-h-[480px] overflow-hidden lg:block">
        {panelInner}
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 backdrop-blur-xs lg:hidden">
          <div className="apple-card h-[82vh] w-full rounded-b-none rounded-t-3xl">
            {panelInner}
          </div>
        </div>
      )}
    </>
  );
}
