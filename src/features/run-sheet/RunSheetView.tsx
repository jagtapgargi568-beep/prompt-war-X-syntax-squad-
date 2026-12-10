import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Radio,
} from 'lucide-react';
import { computeSlotDurationLabel } from '../../lib/fest-math';
import { checkRunSheetAlerts } from '../../lib/validators';
import type {
  FestBrief,
  RunSheetSlot,
  RunSlotStatus,
  VolunteerAssignment,
} from '../pipeline/types';
import { buildGoogleCalendarUrl, downloadFestIcs } from './shareAndCalendar';

interface RunSheetViewProps {
  brief: FestBrief;
  slots: RunSheetSlot[];
  volunteers: VolunteerAssignment[];
  onCycleSlotStatus: (id: string) => void;
  onSetLiveSlot: (id: string) => void;
  onAddSlot: (slot: Omit<RunSheetSlot, 'id' | 'status'>) => void;
}

const STATUS_BADGE: Record<RunSlotStatus, string> = {
  live: 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  done: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  upcoming:
    'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300',
};

/** Day-of Run Sheet view with live timeline state, track filters, overlap checks, and ICS export. */
export function RunSheetView({
  brief,
  slots,
  volunteers,
  onCycleSlotStatus,
  onSetLiveSlot,
  onAddSlot,
}: RunSheetViewProps): React.JSX.Element {
  const [selectedTrack, setSelectedTrack] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [start, setStart] = useState('16:00');
  const [end, setEnd] = useState('17:00');
  const [title, setTitle] = useState('');
  const [track, setTrack] = useState('Operations');
  const [venue, setVenue] = useState(brief.venues[0] || 'Main Auditorium');
  const [ownerTeam, setOwnerTeam] = useState('Stage & Crowd');
  const [notes, setNotes] = useState('');

  const tracks = useMemo(
    () => ['All', ...Array.from(new Set(slots.map((s) => s.track)))],
    [slots]
  );

  const visibleSlots = useMemo(
    () =>
      selectedTrack === 'All' ? slots : slots.filter((s) => s.track === selectedTrack),
    [slots, selectedTrack]
  );

  const liveSlot = useMemo(() => slots.find((s) => s.status === 'live'), [slots]);
  const alerts = useMemo(
    () => checkRunSheetAlerts(slots, volunteers),
    [slots, volunteers]
  );

  const handleCreateSlot = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddSlot({
      start,
      end,
      title: title.trim(),
      track: track.trim() || 'General',
      venue: venue.trim() || 'Main Auditorium',
      ownerTeam,
      notes: notes.trim() || 'Added by organizer',
    });
    setTitle('');
    setNotes('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Day-of Run Sheet
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live event timeline for {brief.festName} on {brief.date}. Click any block to
            cycle status or jump live marker.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadFestIcs(brief, slots)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-100 dark:hover:bg-zinc-800"
          >
            <CalendarPlus
              className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            Export .ICS
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Run Slot
          </button>
        </div>
      </div>

      {liveSlot && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-300 bg-teal-50/80 px-4 py-3 dark:border-teal-800 dark:bg-teal-950/40">
          <div className="flex items-center gap-2.5">
            <Radio
              className="h-4 w-4 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
              Live Now
            </span>
            <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
              {liveSlot.start}–{liveSlot.end}
            </span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {liveSlot.title}
            </span>
          </div>
          <span className="text-xs font-medium text-teal-800 dark:text-teal-300">
            {liveSlot.venue} · {liveSlot.ownerTeam}
          </span>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          {alerts.map((a) => (
            <p
              key={a.id}
              className="flex items-center gap-2 text-xs font-medium text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              {a.message}
            </p>
          ))}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreateSlot}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-6"
        >
          <div>
            <label
              htmlFor="slot-start"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Start
            </label>
            <input
              id="slot-start"
              type="text"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="slot-end"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              End
            </label>
            <input
              id="slot-end"
              type="text"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="slot-title"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Block Title
            </label>
            <input
              id="slot-title"
              type="text"
              required
              placeholder="e.g., Judging Demos & Awards"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="slot-venue"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Venue
            </label>
            <input
              id="slot-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="slot-track"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Track
            </label>
            <input
              id="slot-track"
              type="text"
              value={track}
              onChange={(e) => setTrack(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="sm:col-span-4">
            <label
              htmlFor="slot-notes"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cue / Ops Notes
            </label>
            <input
              id="slot-notes"
              type="text"
              placeholder="Mic check, sponsor intro, attendance QR..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label
              htmlFor="slot-owner"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Owner Squad
            </label>
            <input
              id="slot-owner"
              type="text"
              value={ownerTeam}
              onChange={(e) => setOwnerTeam(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              Save Slot
            </button>
          </div>
        </form>
      )}

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter run sheet by track"
      >
        {tracks.map((tr) => {
          const active = tr === selectedTrack;
          return (
            <button
              key={tr}
              type="button"
              onClick={() => setSelectedTrack(tr)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300 dark:hover:bg-zinc-800'
              }`}
            >
              {tr}
            </button>
          );
        })}
      </div>

      <ol className="relative space-y-4 border-l-2 border-indigo-200 pl-6 dark:border-indigo-900">
        {visibleSlots.map((slot) => {
          const isLive = slot.status === 'live';
          return (
            <li
              key={slot.id}
              className={`relative rounded-2xl border p-4 transition ${
                isLive
                  ? 'border-teal-400 bg-white dark:border-teal-600 dark:bg-zinc-900'
                  : 'border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute -left-[31px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-zinc-950 ${
                  isLive
                    ? 'bg-teal-500 ring-4 ring-teal-200 dark:ring-teal-900/60'
                    : slot.status === 'done'
                      ? 'bg-slate-400 dark:bg-zinc-600'
                      : 'bg-indigo-600 dark:bg-indigo-400'
                }`}
              />

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {slot.start}–{slot.end}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({computeSlotDurationLabel(slot.start, slot.end)})
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-slate-300">
                      {slot.track}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    {slot.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {slot.notes}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin
                        className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
                        aria-hidden="true"
                      />
                      {slot.venue}
                    </span>
                    <span>Squad: {slot.ownerTeam}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCycleSlotStatus(slot.id)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_BADGE[slot.status]}`}
                  >
                    {slot.status === 'done' && (
                      <CheckCircle2
                        className="mr-1 inline h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    )}
                    {slot.status}
                  </button>
                  {!isLive && (
                    <button
                      type="button"
                      onClick={() => onSetLiveSlot(slot.id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
                    >
                      Set Live
                    </button>
                  )}
                  <a
                    href={buildGoogleCalendarUrl(brief, slot)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Add ${slot.title} to Google Calendar`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 dark:border-zinc-700 dark:text-indigo-300 dark:hover:bg-zinc-800"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    GCal
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
