import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { computeGuestStats } from '../../lib/utsav-math';
import type {
  DietaryPreference,
  FamilySide,
  GuestEntry,
  RsvpStatus,
} from '../chat/types';

interface GuestListPanelProps {
  guests: GuestEntry[];
  onChangeGuests: React.Dispatch<React.SetStateAction<GuestEntry[]>>;
}

const RSVP_NEXT: Record<RsvpStatus, RsvpStatus> = {
  pending: 'confirmed',
  confirmed: 'declined',
  declined: 'pending',
};

/** Interactive Indian family guest list with RSVP cycling, dietary counts, and plus-one headcount. */
export function GuestListPanel({
  guests,
  onChangeGuests,
}: GuestListPanelProps): React.JSX.Element {
  const [name, setName] = useState('');
  const [side, setSide] = useState<FamilySide>('Family & Friends');
  const [dietary, setDietary] = useState<DietaryPreference>('Veg');
  const [plusOnes, setPlusOnes] = useState(1);

  const stats = useMemo(() => computeGuestStats(guests), [guests]);

  const handleAdd = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!name.trim()) return;
    onChangeGuests((prev) => [
      ...prev,
      {
        id: `guest-${Date.now()}`,
        name: name.trim(),
        side,
        dietary,
        rsvp: 'pending',
        plusOnes: Math.max(0, plusOnes),
      },
    ]);
    setName('');
    setPlusOnes(1);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-[var(--surface-2)] p-2.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            Total Seats
          </p>
          <p className="text-lg font-bold">{stats.totalHeadcount}</p>
        </div>
        <div className="rounded-2xl bg-[var(--surface-2)] p-2.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Confirmed</p>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {stats.confirmedHeadcount}
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--surface-2)] p-2.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Veg / Jain</p>
          <p className="text-lg font-bold">
            {stats.vegCount} / {stats.jainCount}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="space-y-2 rounded-2xl bg-[var(--surface-2)] p-3"
      >
        <label htmlFor="guest-name" className="block text-xs font-medium">
          Add Family / Guest
        </label>
        <input
          id="guest-name"
          type="text"
          required
          placeholder="e.g., Verma Family"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-[40px] w-full rounded-xl border border-black/10 bg-[var(--surface)] px-3 text-sm dark:border-white/10"
        />
        <div className="grid grid-cols-3 gap-2">
          <select
            aria-label="Family side"
            value={side}
            onChange={(e) => setSide(e.target.value as FamilySide)}
            className="min-h-[38px] rounded-xl border border-black/10 bg-[var(--surface)] px-2 text-xs dark:border-white/10"
          >
            <option value="Bride">Bride</option>
            <option value="Groom">Groom</option>
            <option value="Family & Friends">Family &amp; Friends</option>
          </select>
          <select
            aria-label="Dietary preference"
            value={dietary}
            onChange={(e) => setDietary(e.target.value as DietaryPreference)}
            className="min-h-[38px] rounded-xl border border-black/10 bg-[var(--surface)] px-2 text-xs dark:border-white/10"
          >
            <option value="Veg">Veg</option>
            <option value="Jain">Jain</option>
            <option value="Non-Veg">Non-Veg</option>
          </select>
          <input
            aria-label="Additional family members"
            type="number"
            min={0}
            max={20}
            value={plusOnes}
            onChange={(e) => setPlusOnes(Math.max(0, Number(e.target.value) || 0))}
            className="min-h-[38px] rounded-xl border border-black/10 bg-[var(--surface)] px-2 text-xs dark:border-white/10"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-white transition hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Guest
        </button>
      </form>

      <ul className="space-y-2">
        {guests.map((g) => (
          <li
            key={g.id}
            className="flex items-center justify-between gap-2 rounded-2xl border border-black/5 bg-[var(--surface-2)] px-3.5 py-2.5 dark:border-white/10"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{g.name}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {g.side} · {g.dietary} · {1 + g.plusOnes} seat(s)
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeGuests((prev) =>
                    prev.map((item) =>
                      item.id === g.id ? { ...item, rsvp: RSVP_NEXT[item.rsvp] } : item
                    )
                  )
                }
                className="min-h-[32px] rounded-full border border-black/10 bg-[var(--surface)] px-2.5 text-[11px] font-semibold capitalize dark:border-white/15"
              >
                {g.rsvp}
              </button>
              <button
                type="button"
                aria-label={`Remove ${g.name}`}
                onClick={() =>
                  onChangeGuests((prev) => prev.filter((item) => item.id !== g.id))
                }
                className="min-h-[32px] rounded-full p-1.5 text-[var(--text-muted)] hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
