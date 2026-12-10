import { runFestPipeline } from '../src/features/pipeline/orchestrator';
import { FEST_PRESETS } from '../src/features/pipeline/prompts';
import { buildFestPdf } from '../src/features/run-sheet/exportRunSheet';
import { buildFestIcsContent } from '../src/features/run-sheet/shareAndCalendar';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`Smoke test failed: ${msg}`);
}

async function main(): Promise<void> {
  const events: string[] = [];
  const state = await runFestPipeline(
    FEST_PRESETS[0].brief,
    { mode: 'demo_backup', provider: 'gemini', model: 'gemini-2.5-flash' },
    (ev) => events.push(`${ev.stage}:${ev.status}`)
  );

  assert(events.includes('planner:done'), 'Planner completed');
  assert(events.includes('coordinator:done'), 'Volunteer Coordinator completed');
  assert(state.runSheet.length >= 3, 'Run sheet populated');
  assert(state.volunteerTeams.length >= 4, 'Volunteer teams assigned');
  assert(state.sponsors.length >= 2, 'Sponsor deals generated');

  const ics = buildFestIcsContent(state.brief, state.runSheet);
  assert(ics.includes('BEGIN:VCALENDAR'), 'ICS generated');

  const doc = buildFestPdf(state);
  const bytes = doc.output('arraybuffer').byteLength;
  assert(bytes > 1500, 'PDF bytes valid');

  console.log('SMOKE_TEST_PASSED', {
    eventsCount: events.length,
    runSlots: state.runSheet.length,
    volunteers: state.volunteerTeams.length,
    pdfBytes: bytes,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
