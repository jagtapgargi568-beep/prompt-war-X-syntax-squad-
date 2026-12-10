import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { assessCityBudget, type CampusCityId } from '../src/lib/city-benchmarks';
import {
  computeSponsorMetrics,
  estimateRegistrations,
  parseHHMM,
} from '../src/lib/fest-math';
import { checkRunSheetAlerts, checkVolunteerAlerts } from '../src/lib/validators';
import {
  buildGoogleCalendarUrl,
  decodePlanFromHash,
  encodePlanToHash,
} from '../src/features/run-sheet/shareAndCalendar';
import { FEST_PRESETS } from '../src/features/pipeline/prompts';
import {
  runDemoCoordinator,
  runDemoPlanner,
} from '../src/features/pipeline/backupEngine';

describe('Property-based invariants (fast-check)', () => {
  it('estimateRegistrations never returns negative numbers or zero volunteers', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<'hackathon' | 'workshop' | 'tech_symposium' | 'cultural_fest'>(
          'hackathon',
          'workshop',
          'tech_symposium',
          'cultural_fest'
        ),
        fc.integer({ min: 50, max: 50000 }),
        fc.integer({ min: 0, max: 5000 }),
        fc.integer({ min: 1, max: 6 }),
        fc.integer({ min: 20, max: 10000 }),
        (category, campusReach, ticketPriceInr, teamSizeAvg, expectedFootfall) => {
          const res = estimateRegistrations({
            category,
            campusReach,
            ticketPriceInr,
            teamSizeAvg,
            expectedFootfall,
          });
          expect(res.estimatedRegistrations).toBeGreaterThanOrEqual(10);
          expect(res.estimatedTeams).toBeGreaterThanOrEqual(1);
          expect(res.expectedCheckIns).toBeGreaterThanOrEqual(1);
          expect(res.recommendedVolunteers).toBeGreaterThanOrEqual(4);
          expect(res.foodAndSwagBuffer).toBeGreaterThanOrEqual(res.expectedCheckIns);
          expect(res.projectedTicketRevenueInr).toBe(
            res.estimatedRegistrations * ticketPriceInr
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('computeSponsorMetrics preserves sum invariants across arbitrary deals', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 8 }),
            name: fc.string({ minLength: 1, maxLength: 20 }),
            tier: fc.constantFrom<'Title' | 'Gold' | 'Silver' | 'Community'>(
              'Title',
              'Gold',
              'Silver',
              'Community'
            ),
            amountInr: fc.integer({ min: 0, max: 2_000_000 }),
            deliverables: fc.array(fc.string({ minLength: 1, maxLength: 15 }), {
              minLength: 1,
              maxLength: 5,
            }),
            status: fc.constantFrom<'pledged' | 'confirmed' | 'paid'>(
              'pledged',
              'confirmed',
              'paid'
            ),
            pointOfContact: fc.string({ minLength: 1, maxLength: 20 }),
          }),
          { maxLength: 15 }
        ),
        (sponsors) => {
          const m = computeSponsorMetrics(sponsors);
          expect(m.totalPipelineInr).toBe(m.pledgedInr + m.confirmedInr + m.paidInr);
          expect(m.securedInr).toBe(m.confirmedInr + m.paidInr);
          expect(m.deliverableCount).toBe(
            sponsors.reduce((sum, s) => sum + s.deliverables.length, 0)
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  it('detects any identical-venue overlap deterministically and parses valid HH:MM times', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 20 }),
        fc.integer({ min: 1, max: 3 }),
        (startHr, dur) => {
          const start = `${String(startHr).padStart(2, '0')}:00`;
          const end = `${String(startHr + dur).padStart(2, '0')}:00`;
          expect(parseHHMM(start)).toBe(startHr * 60);
          expect(parseHHMM(end)).toBe((startHr + dur) * 60);

          const overlapAlerts = checkRunSheetAlerts(
            [
              {
                id: 'a',
                start,
                end,
                title: 'A',
                track: 'T',
                venue: 'Main Hall',
                ownerTeam: 'Stage & Crowd',
                status: 'upcoming',
                notes: '',
              },
              {
                id: 'b',
                start,
                end,
                title: 'B',
                track: 'T',
                venue: 'Main Hall',
                ownerTeam: 'Tech & AV',
                status: 'upcoming',
                notes: '',
              },
            ],
            []
          );
          expect(overlapAlerts.some((a) => a.severity === 'error')).toBe(true);

          const shiftAlerts = checkVolunteerAlerts([
            {
              id: 'v1',
              memberName: 'Same Student',
              role: 'Lead',
              team: 'Tech & AV',
              venue: 'Hall A',
              shiftStart: start,
              shiftEnd: end,
              linkedSlotTitle: 'A',
              status: 'assigned',
            },
            {
              id: 'v2',
              memberName: 'Same Student',
              role: 'Crew',
              team: 'Registration Desk',
              venue: 'Hall B',
              shiftStart: start,
              shiftEnd: end,
              linkedSlotTitle: 'B',
              status: 'assigned',
            },
          ]);
          expect(shiftAlerts.some((a) => a.severity === 'error')).toBe(true);
        }
      ),
      { numRuns: 60 }
    );
  });

  it('round-trips shared URL hashes and builds valid Google Calendar & city assessments', () => {
    const brief = FEST_PRESETS[0].brief;
    const p = runDemoPlanner(brief);
    const c = runDemoCoordinator(brief, p);
    const state = {
      brief,
      plannerSummary: p.summary,
      coordinatorSummary: c.summary,
      runSheet: p.runSheet.map((s, i) => ({
        ...s,
        id: `s-${i}`,
        status: 'upcoming' as const,
      })),
      permissions: p.permissions.map((pm, i) => ({
        ...pm,
        id: `pm-${i}`,
        status: 'pending' as const,
      })),
      sponsors: p.sponsors.map((sp, i) => ({ ...sp, id: `sp-${i}` })),
      volunteerTeams: c.volunteerTeams.map((v, i) => ({
        ...v,
        id: `v-${i}`,
        status: 'assigned' as const,
      })),
      briefingNotes: c.briefingNotes,
      reviews: [],
      healthScore: 100,
      usedDemoFallback: true,
    };

    const hash = encodePlanToHash(state);
    const decoded = decodePlanFromHash(hash);
    expect(decoded?.brief.festName).toBe(brief.festName);
    expect(decoded?.runSheet).toHaveLength(state.runSheet.length);
    expect(decodePlanFromHash('#invalid')).toBeNull();

    const gcalUrl = buildGoogleCalendarUrl(brief, state.runSheet[0]);
    expect(gcalUrl).toContain('https://calendar.google.com/calendar/render');

    const cities: CampusCityId[] = [
      'pune',
      'bengaluru',
      'mumbai',
      'delhi_ncr',
      'hyderabad',
    ];
    cities.forEach((city) => {
      const a = assessCityBudget(city, brief);
      expect(a.estimatedBaselineInr).toBeGreaterThan(0);
    });
  });
});
