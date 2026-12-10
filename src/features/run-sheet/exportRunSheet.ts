import { jsPDF } from 'jspdf';
import type { FestPlanState } from '../pipeline/types';
import { NOTO_SANS_BOLD_B64, NOTO_SANS_REGULAR_B64 } from './notoFont';

function formatInrPdf(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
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
    addLine(
      `[${p.status.toUpperCase()}] ${p.authority}: ${p.requirement} (Due ${p.deadline})`,
      9.5
    );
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
