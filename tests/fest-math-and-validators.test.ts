import { describe, expect, it } from 'vitest';
import {
  runDemoCoordinator,
  runDemoPlanner,
} from '../src/features/pipeline/backupEngine';
import { FEST_PRESETS } from '../src/features/pipeline/prompts';
import { TtlCache, buildCacheKey } from '../src/lib/cache';
import { toErrorMessage } from '../src/lib/errors';
import {
  computeSlotDurationLabel,
  computeSponsorMetrics,
  estimateRegistrations,
  findUnstaffedRunSlots,
  isValidISODate,
} from '../src/lib/fest-math';
import { SlidingWindowRateLimiter } from '../src/lib/rate-limit';
import {
  checkRunSheetAlerts,
  checkSponsorAlerts,
  checkVolunteerAlerts,
  validateFestBrief,
} from '../src/lib/validators';

describe('FestFlow math, validators, caching, and rate limiting', () => {
  it('computes registration estimates across categories and pricing tiers', () => {
    const hackFree = estimateRegistrations({
      category: 'hackathon',
      campusReach: 3200,
      ticketPriceInr: 0,
      teamSizeAvg: 4,
      expectedFootfall: 360,
    });
    expect(hackFree.estimatedRegistrations).toBeGreaterThan(250);
    expect(hackFree.estimatedTeams).toBeGreaterThan(60);
    expect(hackFree.projectedTicketRevenueInr).toBe(0);

    const culturalPaid = estimateRegistrations({
      category: 'cultural_fest',
      campusReach: 5000,
      ticketPriceInr: 499,
      teamSizeAvg: 1,
      expectedFootfall: 1200,
    });
    expect(culturalPaid.projectedTicketRevenueInr).toBeGreaterThan(100000);
    expect(culturalPaid.foodAndSwagBuffer).toBeGreaterThanOrEqual(
      culturalPaid.expectedCheckIns
    );
  });

  it('validates briefs cleanly and rejects past dates or empty names', () => {
    const preset = FEST_PRESETS[0].brief;
    expect(() => validateFestBrief(preset)).not.toThrow();

    expect(() => validateFestBrief({ ...preset, festName: '   ' })).toThrow(
      /Fest or event name is required/
    );

    expect(() => validateFestBrief({ ...preset, date: '2020-01-01' })).toThrow(/past/i);

    expect(isValidISODate('2099-11-20')).toBe(true);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(computeSlotDurationLabel('10:00', '12:15')).toBe('2h 15m');
    expect(computeSlotDurationLabel('14:00', '13:00')).toBe('Invalid window');
  });

  it('detects venue clashes, double-booked volunteer shifts, unstaffed slots, and sponsor gaps', () => {
    const brief = FEST_PRESETS[1].brief;
    const pOut = runDemoPlanner(brief);
    const cOut = runDemoCoordinator(brief, pOut);

    const slots = pOut.runSheet.map((s, i) => ({
      ...s,
      id: `s-${i}`,
      status: 'upcoming' as const,
    }));
    const vols = cOut.volunteerTeams.map((v, i) => ({
      ...v,
      id: `v-${i}`,
      status: 'assigned' as const,
    }));

    expect(checkVolunteerAlerts(vols)).toEqual([]);

    const conflictingSlots = [
      ...slots,
      { ...slots[0], id: 's-clash', title: 'Duplicate Slot Same Venue' },
    ];
    expect(
      checkRunSheetAlerts(conflictingSlots, vols).some((a) => a.severity === 'error')
    ).toBe(true);

    const doubleBooked = [...vols, { ...vols[0], id: 'v-dup', venue: 'Atrium' }];
    expect(checkVolunteerAlerts(doubleBooked).length).toBeGreaterThan(0);

    const gaps = findUnstaffedRunSlots(
      [
        {
          id: 'late',
          start: '01:00',
          end: '02:00',
          title: 'Locked Lab Sweep',
          track: 'Ops',
          venue: 'Secret Annex',
          ownerTeam: 'Tech & AV',
          status: 'upcoming',
          notes: '',
        },
      ],
      vols
    );
    expect(gaps).toContain('Locked Lab Sweep');

    const sponsorAlerts = checkSponsorAlerts([
      {
        id: 'sp-bad',
        name: 'Unverified Sponsor',
        tier: 'Silver',
        amountInr: -100,
        deliverables: [],
        status: 'pledged',
        pointOfContact: 'Alex',
      },
    ]);
    expect(sponsorAlerts).toHaveLength(2);

    const metrics = computeSponsorMetrics(
      pOut.sponsors.map((sp, i) => ({ ...sp, id: `sp-${i}` }))
    );
    expect(metrics.totalPipelineInr).toBeGreaterThan(0);
  });

  it('handles TTL caching, error formatting, and rate limits cleanly', () => {
    const cache = new TtlCache<string>(1000);
    const k = buildCacheKey({ fest: 'FestFlow', stage: 1 });
    cache.set(k, 'cached');
    expect(cache.get(k)).toBe('cached');

    const limiter = new SlidingWindowRateLimiter(60000, 2);
    expect(limiter.check('10.0.0.1').allowed).toBe(true);
    expect(limiter.check('10.0.0.1').allowed).toBe(true);
    expect(limiter.check('10.0.0.1').allowed).toBe(false);

    expect(toErrorMessage(new Error('boom'))).toBe('boom');
    expect(toErrorMessage('unexpected', 'fallback')).toBe('fallback');
  });
});
