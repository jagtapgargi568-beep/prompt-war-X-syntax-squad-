import { FEST_PRESETS } from '../src/features/pipeline/prompts';
import { runDemoCoordinator, runDemoPlanner } from '../src/features/pipeline/backupEngine';
import {
  computeSlotDurationLabel,
  computeSponsorMetrics,
  estimateRegistrations,
  findUnstaffedRunSlots,
  isValidISODate,
} from '../src/lib/fest-math';
import {
  checkRunSheetAlerts,
  checkSponsorAlerts,
  checkVolunteerAlerts,
  validateFestBrief,
} from '../src/lib/validators';

let passed = 0;
function assert(cond: boolean, name: string): void {
  if (!cond) throw new Error(`Validator test failed: ${name}`);
  passed += 1;
}

const sample = FEST_PRESETS[0].brief;
validateFestBrief(sample);
passed += 1;

assert(isValidISODate('2099-05-15'), 'Valid future date');
assert(!isValidISODate('2026-02-30'), 'Invalid Feb 30');
assert(computeSlotDurationLabel('09:00', '10:30') === '1h 30m', 'Duration label');

const estFree = estimateRegistrations({
  category: 'hackathon',
  campusReach: 3000,
  ticketPriceInr: 0,
  teamSizeAvg: 4,
  expectedFootfall: 350,
});
assert(estFree.estimatedRegistrations > 200, 'Hackathon free estimate positive');
assert(estFree.recommendedVolunteers >= 4, 'Recommends minimum volunteers');

const estPaid = estimateRegistrations({
  category: 'hackathon',
  campusReach: 3000,
  ticketPriceInr: 999,
  teamSizeAvg: 4,
  expectedFootfall: 350,
});
assert(estPaid.projectedTicketRevenueInr > 0, 'Paid ticket generates ticket revenue');

const pOut = runDemoPlanner(sample);
const cOut = runDemoCoordinator(sample, pOut);
const runSlots = pOut.runSheet.map((s, i) => ({
  ...s,
  id: `s-${i}`,
  status: 'upcoming' as const,
}));
const volunteers = cOut.volunteerTeams.map((v, i) => ({
  ...v,
  id: `v-${i}`,
  status: 'assigned' as const,
}));

assert(checkVolunteerAlerts(volunteers).length === 0, 'Demo volunteers have no clashes');
assert(
  checkRunSheetAlerts(runSlots, volunteers).filter((a) => a.severity === 'error').length === 0,
  'Demo run sheet has no venue overlaps'
);

const clashingVols = [
  ...volunteers,
  { ...volunteers[0], id: 'v-dup', venue: 'Other Hall' },
];
assert(checkVolunteerAlerts(clashingVols).length > 0, 'Detects double-booked volunteer');

const spMetrics = computeSponsorMetrics(
  pOut.sponsors.map((sp, i) => ({ ...sp, id: `sp-${i}` }))
);
assert(spMetrics.totalPipelineInr > 0, 'Computes sponsor pipeline total');
assert(
  checkSponsorAlerts([{ id: 'x', name: 'Bad', tier: 'Silver', amountInr: -5, deliverables: [], status: 'pledged', pointOfContact: 'x' }]).length === 2,
  'Detects negative amount and empty deliverables'
);

const unstaffed = findUnstaffedRunSlots(
  [
    {
      id: 'u1',
      start: '01:00',
      end: '02:00',
      title: 'Late Night Check',
      track: 'Ops',
      venue: 'Basement Vault',
      ownerTeam: 'Tech & AV',
      status: 'upcoming',
      notes: '',
    },
  ],
  volunteers
);
assert(unstaffed.includes('Late Night Check'), 'Flags unstaffed venue window');

console.log(`VALIDATOR_TESTS_PASSED (${passed} checks)`);
