import { useMemo, useState } from 'react';
import { AlertTriangle, Clock, MapPin, Plus, Users } from 'lucide-react';
import { checkVolunteerAlerts } from '../../lib/validators';
import type {
  VolunteerAssignment,
  VolunteerStatus,
  VolunteerTeamName,
} from '../pipeline/types';

interface VolunteerBoardViewProps {
  volunteers: VolunteerAssignment[];
  briefingNotes: string[];
  venues: string[];
  onCycleStatus: (id: string) => void;
  onAddVolunteer: (item: Omit<VolunteerAssignment, 'id' | 'status'>) => void;
}

const TEAMS: VolunteerTeamName[] = [
  'Registration Desk',
  'Tech & AV',
  'Sponsor Liaison',
  'Stage & Crowd',
  'Hospitality & Swag',
  'Permissions & Security',
];

const VOL_STATUS_STYLE: Record<VolunteerStatus, string> = {
  assigned:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-slate-200',
  active:
    'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  completed:
    'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
};

/** Volunteer & Team Assignment Board grouping roles, shifts, venues, and clash checks. */
export function VolunteerBoardView({
  volunteers,
  briefingNotes,
  venues,
  onCycleStatus,
  onAddVolunteer,
}: VolunteerBoardViewProps): React.JSX.Element {
  const [teamFilter, setTeamFilter] = useState<'All' | VolunteerTeamName>('All');
  const [showForm, setShowForm] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [role, setRole] = useState('');
  const [team, setTeam] = useState<VolunteerTeamName>('Registration Desk');
  const [venue, setVenue] = useState(venues[0] || 'Main Auditorium');
  const [shiftStart, setShiftStart] = useState('09:00');
  const [shiftEnd, setShiftEnd] = useState('13:00');

  const alerts = useMemo(() => checkVolunteerAlerts(volunteers), [volunteers]);

  const filtered = useMemo(
    () =>
      teamFilter === 'All'
        ? volunteers
        : volunteers.filter((v) => v.team === teamFilter),
    [volunteers, teamFilter]
  );

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!memberName.trim() || !role.trim()) return;
    onAddVolunteer({
      memberName: memberName.trim(),
      role: role.trim(),
      team,
      venue: venue.trim() || 'Main Auditorium',
      shiftStart,
      shiftEnd,
      linkedSlotTitle: 'General Floor Operations',
    });
    setMemberName('');
    setRole('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Volunteer &amp; Team Assignment Board
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Assigned by Stage 2 Volunteer Coordinator across {volunteers.length} active
            shifts. Click status to check volunteers in/out.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Assign Volunteer
        </button>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950/40">
          {alerts.map((a) => (
            <p
              key={a.id}
              className="flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {a.message}
            </p>
          ))}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-6"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="vol-name"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Student Name
            </label>
            <input
              id="vol-name"
              required
              placeholder="e.g., Coordinator Name"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="vol-role"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Role / Duty
            </label>
            <input
              id="vol-role"
              required
              placeholder="e.g., Stage Mic Handler"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="vol-team"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Squad
            </label>
            <select
              id="vol-team"
              value={team}
              onChange={(e) => setTeam(e.target.value as VolunteerTeamName)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              {TEAMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="vol-venue"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Venue
            </label>
            <input
              id="vol-venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="vol-start"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Shift Start
            </label>
            <input
              id="vol-start"
              value={shiftStart}
              onChange={(e) => setShiftStart(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="vol-end"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Shift End
            </label>
            <input
              id="vol-end"
              value={shiftEnd}
              onChange={(e) => setShiftEnd(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="flex items-end sm:col-span-4">
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              Add to Roster
            </button>
          </div>
        </form>
      )}

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter volunteers by squad"
      >
        {(['All', ...TEAMS] as const).map((t) => {
          const active = teamFilter === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTeamFilter(t)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300 dark:hover:bg-zinc-800'
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((v) => (
          <div
            key={v.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    {v.team}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-50">
                    {v.memberName}
                  </h3>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {v.role}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onCycleStatus(v.id)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${VOL_STATUS_STYLE[v.status]}`}
                >
                  {v.status}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-zinc-800 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-800 dark:text-slate-200">
                <Clock
                  className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"
                  aria-hidden="true"
                />
                {v.shiftStart}–{v.shiftEnd}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin
                  className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
                  aria-hidden="true"
                />
                {v.venue}
              </span>
            </div>
          </div>
        ))}
      </div>

      {briefingNotes.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Coordinator Handoff Notes
          </h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {briefingNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
