import { z } from 'zod';
import type {
  FestBrief,
  RunSheetSlot,
  SponsorDeal,
  ValidationAlert,
  VolunteerAssignment,
} from '../features/pipeline/types';
import {
  findUnstaffedRunSlots,
  isValidISODate,
  parseHHMM,
  todayLocalISO,
} from './fest-math';

export const FestCategorySchema = z.enum([
  'hackathon',
  'workshop',
  'cultural_fest',
  'tech_symposium',
]);

export const FestBriefSchema = z.object({
  festName: z.string().trim().min(1, 'Fest or event name is required.'),
  category: FestCategorySchema,
  collegeName: z.string().trim().min(1, 'College / campus name is required.'),
  date: z.string().refine(isValidISODate, 'Please choose a valid YYYY-MM-DD date.'),
  expectedFootfall: z.number().int().positive('Expected footfall must be above 0.'),
  budgetInr: z.number().positive('Total budget must be greater than ₹0.'),
  campusReach: z.number().int().positive('Campus reach must be above 0.'),
  ticketPriceInr: z.number().min(0, 'Ticket price cannot be negative.'),
  teamSizeAvg: z.number().min(1, 'Team size must be at least 1.'),
  venues: z.array(z.string().trim().min(1)).min(1, 'At least one venue is required.'),
  notes: z.string(),
});

export const PlannerOutputSchema = z.object({
  summary: z.string().trim().min(1),
  runSheet: z
    .array(
      z.object({
        start: z.string().trim().min(4),
        end: z.string().trim().min(4),
        title: z.string().trim().min(1),
        track: z.string().trim().min(1),
        venue: z.string().trim().min(1),
        ownerTeam: z.string().trim().min(1),
        notes: z.string(),
      })
    )
    .min(3),
  permissions: z
    .array(
      z.object({
        authority: z.string().trim().min(1),
        requirement: z.string().trim().min(1),
        deadline: z
          .string()
          .refine(isValidISODate, 'Permission deadline must be YYYY-MM-DD'),
      })
    )
    .min(2),
  sponsors: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        tier: z.enum(['Title', 'Gold', 'Silver', 'Community']),
        amountInr: z.number().nonnegative(),
        deliverables: z.array(z.string().trim().min(1)).min(1),
        status: z.enum(['pledged', 'confirmed', 'paid']),
        pointOfContact: z.string().trim().min(1),
      })
    )
    .min(2),
});

export const VolunteerTeamEnum = z.enum([
  'Registration Desk',
  'Tech & AV',
  'Sponsor Liaison',
  'Stage & Crowd',
  'Hospitality & Swag',
  'Permissions & Security',
]);

export const CoordinatorOutputSchema = z.object({
  summary: z.string().trim().min(1),
  volunteerTeams: z
    .array(
      z.object({
        memberName: z.string().trim().min(1),
        role: z.string().trim().min(1),
        team: VolunteerTeamEnum,
        venue: z.string().trim().min(1),
        shiftStart: z.string().trim().min(4),
        shiftEnd: z.string().trim().min(4),
        linkedSlotTitle: z.string().trim().min(1),
      })
    )
    .min(4),
  briefingNotes: z.array(z.string().trim().min(1)).min(2),
});

export const CriticOutputSchema = z.object({
  verdict: z.enum(['pass', 'fail']),
  issues: z.array(
    z.object({
      targetArea: z.enum(['run_sheet', 'permissions', 'sponsors', 'volunteers']),
      severity: z.enum(['critical', 'major', 'minor']),
      critique: z.string().trim().min(1),
      fixAction: z.string().trim().min(1),
    })
  ),
});

/** Validates FestBrief fields and rejects past event dates. */
export function validateFestBrief(brief: FestBrief): void {
  const parsed = FestBriefSchema.safeParse(brief);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid fest brief.');
  }
  if (brief.date < todayLocalISO()) {
    throw new Error(`Event date (${brief.date}) cannot be in the past.`);
  }
}

/** Runs deterministic checks on RunSheet slots (valid windows + same-venue overlaps + staffing). */
export function checkRunSheetAlerts(
  slots: RunSheetSlot[],
  volunteers: VolunteerAssignment[]
): ValidationAlert[] {
  const alerts: ValidationAlert[] = [];

  for (const slot of slots) {
    const startMin = parseHHMM(slot.start);
    const endMin = parseHHMM(slot.end);
    if (startMin === null || endMin === null || endMin <= startMin) {
      alerts.push({
        id: `slot-window-${slot.id}`,
        area: 'run_sheet',
        severity: 'error',
        message: `"${slot.title}" has an invalid time window (${slot.start}–${slot.end}).`,
      });
    }
  }

  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (a.venue.trim().toLowerCase() !== b.venue.trim().toLowerCase()) continue;
      const aS = parseHHMM(a.start);
      const aE = parseHHMM(a.end);
      const bS = parseHHMM(b.start);
      const bE = parseHHMM(b.end);
      if (
        aS !== null &&
        aE !== null &&
        bS !== null &&
        bE !== null &&
        aS < bE &&
        aE > bS
      ) {
        alerts.push({
          id: `slot-overlap-${a.id}-${b.id}`,
          area: 'run_sheet',
          severity: 'error',
          message: `Venue clash at ${a.venue}: "${a.title}" overlaps with "${b.title}".`,
        });
      }
    }
  }

  const unstaffed = findUnstaffedRunSlots(slots, volunteers);
  if (unstaffed.length > 0) {
    alerts.push({
      id: 'slot-unstaffed',
      area: 'run_sheet',
      severity: 'warning',
      message: `${unstaffed.length} run-sheet slot(s) need venue volunteer coverage: ${unstaffed.slice(0, 2).join(', ')}.`,
    });
  }

  return alerts;
}

/** Runs deterministic checks on Volunteer shifts (valid ranges + double-booked volunteer). */
export function checkVolunteerAlerts(
  volunteers: VolunteerAssignment[]
): ValidationAlert[] {
  const alerts: ValidationAlert[] = [];

  for (const v of volunteers) {
    const s = parseHHMM(v.shiftStart);
    const e = parseHHMM(v.shiftEnd);
    if (s === null || e === null || e <= s) {
      alerts.push({
        id: `shift-window-${v.id}`,
        area: 'volunteers',
        severity: 'error',
        message: `${v.memberName}'s shift (${v.shiftStart}–${v.shiftEnd}) is invalid.`,
      });
    }
  }

  for (let i = 0; i < volunteers.length; i++) {
    for (let j = i + 1; j < volunteers.length; j++) {
      const a = volunteers[i];
      const b = volunteers[j];
      if (a.memberName.trim().toLowerCase() !== b.memberName.trim().toLowerCase())
        continue;
      const aS = parseHHMM(a.shiftStart);
      const aE = parseHHMM(a.shiftEnd);
      const bS = parseHHMM(b.shiftStart);
      const bE = parseHHMM(b.shiftEnd);
      if (
        aS !== null &&
        aE !== null &&
        bS !== null &&
        bE !== null &&
        aS < bE &&
        aE > bS
      ) {
        alerts.push({
          id: `shift-clash-${a.id}-${b.id}`,
          area: 'volunteers',
          severity: 'error',
          message: `${a.memberName} is double-booked (${a.shiftStart}–${a.shiftEnd} & ${b.shiftStart}–${b.shiftEnd}).`,
        });
      }
    }
  }

  return alerts;
}

/** Runs deterministic checks on Sponsor deals (amounts & deliverables). */
export function checkSponsorAlerts(sponsors: SponsorDeal[]): ValidationAlert[] {
  const alerts: ValidationAlert[] = [];
  for (const s of sponsors) {
    if (s.amountInr < 0) {
      alerts.push({
        id: `sponsor-neg-${s.id}`,
        area: 'sponsors',
        severity: 'error',
        message: `${s.name} cannot have a negative sponsorship amount.`,
      });
    }
    if (s.deliverables.length === 0) {
      alerts.push({
        id: `sponsor-del-${s.id}`,
        area: 'sponsors',
        severity: 'warning',
        message: `${s.name} has no assigned deliverables yet.`,
      });
    }
  }
  return alerts;
}
