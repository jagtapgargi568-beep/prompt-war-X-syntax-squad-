import { jsPDF } from 'jspdf';
import type { FestBrief, FestPlanState, RunSheetSlot } from '../pipeline/types';
import { NOTO_SANS_BOLD_B64, NOTO_SANS_REGULAR_B64 } from './notoFont';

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

function formatInrPdf(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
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
export function buildFestIcsContent(brief: FestBrief, runSheet: RunSheetSlot[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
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

/** Builds a clean light-themed PDF dossier embedding Noto Sans so ₹ renders natively. */
export function buildFestPdf(state: FestPlanState): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.addFileToVFS('NotoSans-Regular.ttf', NOTO_SANS_REGULAR_B64);
  doc.addFileToVFS('NotoSans-Bold.ttf', NOTO_SANS_BOLD_B64);
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
  doc.setFont('NotoSans', 'normal');

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const width = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number): void => {
    if (y + needed > 278) {
      doc.addPage();
      y = 18;
    }
  };

  const addHeading = (text: string): void => {
    ensureSpace(14);
    y += 4;
    doc.setFont('NotoSans', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(79, 70, 229);
    doc.text(text, margin, y);
    y += 2;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  const addLine = (text: string, size = 9.5, indent = 0): void => {
    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(text, width - indent) as string[];
    for (const line of wrapped) {
      ensureSpace(6);
      doc.text(line, margin + indent, y);
      y += 4.6;
    }
  };

  doc.setFont('NotoSans', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(`FestFlow Ops Dossier — ${state.brief.festName}`, margin, y);
  y += 6.5;
  addLine(
    `${state.brief.collegeName} | Date: ${state.brief.date} | Footfall: ${state.brief.expectedFootfall} | Budget: ${formatInrPdf(state.brief.budgetInr)} | Health: ${state.healthScore}/100`,
    9.5
  );

  addHeading('1. Day-of Run Sheet');
  for (const s of state.runSheet) {
    addLine(`${s.start}–${s.end}  ${s.title} (${s.venue} • ${s.ownerTeam})`, 9.5);
  }

  addHeading('2. Volunteer Shifts');
  for (const v of state.volunteerTeams) {
    addLine(
      `${v.memberName} — ${v.role} [${v.team}] | ${v.shiftStart}–${v.shiftEnd} @ ${v.venue}`,
      9.5
    );
  }

  addHeading('3. Sponsor Tracker');
  for (const sp of state.sponsors) {
    addLine(
      `${sp.name} (${sp.tier}, ${sp.status.toUpperCase()}): ${formatInrPdf(sp.amountInr)} — ${sp.deliverables.join(', ')}`,
      9.5
    );
  }

  addHeading('4. Campus Permissions & Approvals');
  for (const p of state.permissions) {
    addLine(`[${p.status.toUpperCase()}] ${p.authority}: ${p.requirement} (Due ${p.deadline})`, 9.5);
  }

  if (state.reviews.length > 0) {
    addHeading('5. Independent Critic Audit (Before -> After)');
    for (const r of state.reviews) {
      addLine(`[${r.severity.toUpperCase()}] ${r.critique}`, 9.5);
      addLine(`Before: ${r.beforeSummary} -> After: ${r.afterSummary}`, 9, 4);
    }
  }

  return doc;
}

/** Exports and downloads the FestFlow operations dossier PDF. */
export function downloadFestPdf(state: FestPlanState): void {
  const doc = buildFestPdf(state);
  const slug = state.brief.festName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${slug || 'festflow'}-dossier.pdf`);
}
