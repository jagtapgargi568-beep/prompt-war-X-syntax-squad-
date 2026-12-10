import type { FestBrief, FestPlanState, RunSheetSlot } from '../pipeline/types';

function toIcsDateTime(dateISO: string, hhmm: string): string {
  const datePart = dateISO.replace(/-/g, '');
  const [h = '09', m = '00'] = hhmm.split(':');
  return `${datePart}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/** Builds a Google Calendar event creation URL for a single run-sheet slot. */
export function buildGoogleCalendarUrl(brief: FestBrief, slot: RunSheetSlot): string {
  const dates = `${toIcsDateTime(brief.date, slot.start)}/${toIcsDateTime(brief.date, slot.end)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${brief.festName}: ${slot.title}`,
    dates,
    location: `${slot.venue}, ${brief.collegeName}`,
    details: `Track: ${slot.track} | Squad: ${slot.ownerTeam}\n${slot.notes}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Encodes a FestPlanState into a UTF-8 safe URL hash parameter for zero-backend sharing. */
export function encodePlanToHash(state: FestPlanState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#plan=${b64}`;
}

/** Decodes a shared `#plan=...` URL hash back into FestPlanState, or returns null if invalid. */
export function decodePlanFromHash(hash: string): FestPlanState | null {
  if (!hash.startsWith('#plan=')) return null;
  try {
    const raw = hash.slice('#plan='.length).replace(/-/g, '+').replace(/_/g, '/');
    const pad = raw.length % 4 === 0 ? '' : '='.repeat(4 - (raw.length % 4));
    const binary = atob(raw + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const decoded = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(decoded) as Partial<FestPlanState>;
    if (!parsed?.brief?.festName || !Array.isArray(parsed.runSheet)) return null;
    return parsed as FestPlanState;
  } catch {
    return null;
  }
}

/** Builds RFC-5545 `.ics` calendar string for the FestFlow day-of run sheet. */
export function buildFestIcsContent(
  brief: FestBrief,
  runSheet: RunSheetSlot[]
): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FestFlow//College Fest & Tech Event Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  runSheet.forEach((slot, idx) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:festflow-${brief.date}-${idx}@local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsDateTime(brief.date, slot.start)}`,
      `DTEND:${toIcsDateTime(brief.date, slot.end)}`,
      `SUMMARY:${escapeIcsText(`${brief.festName}: ${slot.title}`)}`,
      `LOCATION:${escapeIcsText(slot.venue)}`,
      `DESCRIPTION:${escapeIcsText(`Track: ${slot.track} | Team: ${slot.ownerTeam} | ${slot.notes}`)}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Triggers browser download of `.ics` run-sheet calendar file. */
export function downloadFestIcs(brief: FestBrief, runSheet: RunSheetSlot[]): void {
  const content = buildFestIcsContent(brief, runSheet);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = brief.festName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.download = `${slug || 'festflow'}-run-sheet.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
