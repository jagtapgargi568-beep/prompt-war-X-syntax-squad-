import type {
  FestEventCategory,
  RunSheetSlot,
  SponsorDeal,
  VolunteerAssignment,
} from '../features/pipeline/types';

export interface RegistrationEstimateInput {
  category: FestEventCategory;
  campusReach: number;
  ticketPriceInr: number;
  teamSizeAvg: number;
  expectedFootfall: number;
}

export interface RegistrationEstimateResult {
  estimatedRegistrations: number;
  estimatedTeams: number;
  expectedCheckIns: number;
  recommendedVolunteers: number;
  foodAndSwagBuffer: number;
  projectedTicketRevenueInr: number;
  conversionRatePct: number;
  showUpRatePct: number;
}

export interface SponsorMetrics {
  pledgedInr: number;
  confirmedInr: number;
  paidInr: number;
  totalPipelineInr: number;
  securedInr: number;
  deliverableCount: number;
}

const CATEGORY_CONVERSION: Record<FestEventCategory, number> = {
  hackathon: 0.14,
  workshop: 0.11,
  tech_symposium: 0.18,
  cultural_fest: 0.28,
};

const CATEGORY_SHOW_UP: Record<FestEventCategory, number> = {
  hackathon: 0.78,
  workshop: 0.72,
  tech_symposium: 0.8,
  cultural_fest: 0.86,
};

const VOLUNTEER_RATIO: Record<FestEventCategory, number> = {
  hackathon: 10, // 1 volunteer per 10 attendees
  workshop: 15,
  tech_symposium: 14,
  cultural_fest: 18,
};

/** Computes today's local calendar date in YYYY-MM-DD format. */
export function todayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Validates an ISO YYYY-MM-DD calendar date strictly. */
export function isValidISODate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Parses 24h HH:MM time into minutes since midnight; returns null if invalid. */
export function parseHHMM(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

/** Formats duration between HH:MM strings cleanly (e.g. "1h 30m"). */
export function computeSlotDurationLabel(start: string, end: string): string {
  const s = parseHHMM(start);
  const e = parseHHMM(end);
  if (s === null || e === null || e <= s) return 'Invalid window';
  const diff = e - s;
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

/** Computes registration, check-in, volunteer staffing, and ticket revenue projections deterministically. */
export function estimateRegistrations(
  input: RegistrationEstimateInput
): RegistrationEstimateResult {
  const baseConversion = CATEGORY_CONVERSION[input.category];
  const priceFactor =
    input.ticketPriceInr <= 0
      ? 1
      : input.ticketPriceInr <= 299
        ? 0.76
        : input.ticketPriceInr <= 799
          ? 0.54
          : 0.38;

  const effectiveRate = baseConversion * priceFactor;
  const reachBased = Math.round(Math.max(0, input.campusReach) * effectiveRate);
  const capTarget = Math.max(0, Math.round(input.expectedFootfall * 1.15));
  const estimatedRegistrations = Math.max(
    10,
    capTarget > 0
      ? Math.min(
          capTarget,
          Math.max(reachBased, Math.round(input.expectedFootfall * 0.9))
        )
      : reachBased
  );

  const teamSize = Math.max(1, Math.min(6, Math.round(input.teamSizeAvg)));
  const estimatedTeams = Math.max(1, Math.ceil(estimatedRegistrations / teamSize));
  const showUpRate = CATEGORY_SHOW_UP[input.category];
  const expectedCheckIns = Math.max(1, Math.round(estimatedRegistrations * showUpRate));
  const recommendedVolunteers = Math.max(
    4,
    Math.ceil(expectedCheckIns / VOLUNTEER_RATIO[input.category])
  );
  const foodAndSwagBuffer = Math.ceil(expectedCheckIns * 1.1);
  const projectedTicketRevenueInr = Math.max(
    0,
    estimatedRegistrations * Math.max(0, input.ticketPriceInr)
  );

  return {
    estimatedRegistrations,
    estimatedTeams,
    expectedCheckIns,
    recommendedVolunteers,
    foodAndSwagBuffer,
    projectedTicketRevenueInr,
    conversionRatePct: Math.round(effectiveRate * 100),
    showUpRatePct: Math.round(showUpRate * 100),
  };
}

/** Computes INR totals and deliverable count across SponsorDeals. */
export function computeSponsorMetrics(sponsors: SponsorDeal[]): SponsorMetrics {
  let pledgedInr = 0;
  let confirmedInr = 0;
  let paidInr = 0;
  let deliverableCount = 0;

  for (const s of sponsors) {
    const amt = Math.max(0, Math.round(s.amountInr));
    deliverableCount += s.deliverables.length;
    if (s.status === 'pledged') pledgedInr += amt;
    if (s.status === 'confirmed') confirmedInr += amt;
    if (s.status === 'paid') paidInr += amt;
  }

  return {
    pledgedInr,
    confirmedInr,
    paidInr,
    totalPipelineInr: pledgedInr + confirmedInr + paidInr,
    securedInr: confirmedInr + paidInr,
    deliverableCount,
  };
}

/** Finds run-sheet slots whose time window has zero overlapping volunteer shifts in that venue. */
export function findUnstaffedRunSlots(
  slots: RunSheetSlot[],
  volunteers: VolunteerAssignment[]
): string[] {
  const unstaffed: string[] = [];
  for (const slot of slots) {
    const sStart = parseHHMM(slot.start);
    const sEnd = parseHHMM(slot.end);
    if (sStart === null || sEnd === null) continue;
    const covered = volunteers.some((v) => {
      const vStart = parseHHMM(v.shiftStart);
      const vEnd = parseHHMM(v.shiftEnd);
      if (vStart === null || vEnd === null) return false;
      const timeOverlaps = vStart < sEnd && vEnd > sStart;
      const venueMatches =
        v.venue.trim().toLowerCase() === slot.venue.trim().toLowerCase() ||
        v.venue.trim().toLowerCase() === 'all zones';
      return timeOverlaps && venueMatches;
    });
    if (!covered) {
      unstaffed.push(slot.title);
    }
  }
  return unstaffed;
}
