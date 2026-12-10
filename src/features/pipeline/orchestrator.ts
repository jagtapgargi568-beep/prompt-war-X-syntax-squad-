import {
  CoordinatorOutputSchema,
  PlannerOutputSchema,
  validateFestBrief,
} from '../../lib/validators';
import { runDemoCoordinator, runDemoPlanner } from './backupEngine';
import { callFestAgentJson } from './llmClient';
import { COORDINATOR_SYSTEM_PROMPT, PLANNER_SYSTEM_PROMPT } from './prompts';
import type {
  CoordinatorAgentOutput,
  FestBrief,
  FestPlanState,
  PipelineConfig,
  PipelineEvent,
  PlannerAgentOutput,
} from './types';

function timestampNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

async function pauseMs(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function hydrateState(
  brief: FestBrief,
  planner: PlannerAgentOutput,
  coordinator: CoordinatorAgentOutput,
  usedDemoFallback: boolean
): FestPlanState {
  return {
    brief,
    plannerSummary: planner.summary,
    coordinatorSummary: coordinator.summary,
    runSheet: planner.runSheet.map((slot, idx) => ({
      ...slot,
      id: `slot-${idx + 1}`,
      status: idx === 0 ? 'live' : 'upcoming',
    })),
    permissions: planner.permissions.map((perm, idx) => ({
      ...perm,
      id: `perm-${idx + 1}`,
      status: idx === 0 ? 'submitted' : 'pending',
    })),
    sponsors: planner.sponsors.map((sp, idx) => ({
      ...sp,
      id: `sp-${idx + 1}`,
    })),
    volunteerTeams: coordinator.volunteerTeams.map((v, idx) => ({
      ...v,
      id: `vol-${idx + 1}`,
      status: idx < 2 ? 'active' : 'assigned',
    })),
    briefingNotes: coordinator.briefingNotes,
    usedDemoFallback,
  };
}

/**
 * Executes the 2-stage FestFlow AI pipeline:
 * Stage 1 (Planner) -> Stage 2 (Volunteer Coordinator), falling back cleanly to Demo Mode if needed.
 */
export async function runFestPipeline(
  brief: FestBrief,
  config: PipelineConfig,
  onEvent: (event: PipelineEvent) => void,
  signal?: AbortSignal
): Promise<FestPlanState> {
  validateFestBrief(brief);

  let usedDemo = config.mode === 'demo_backup';
  let plannerOut: PlannerAgentOutput;

  onEvent({
    stage: 'planner',
    status: 'running',
    message: `Stage 1 Planner organizing venues, campus permissions & sponsors for ${brief.festName}...`,
    time: timestampNow(),
  });

  if (!usedDemo) {
    try {
      plannerOut = await callFestAgentJson(
        config,
        PLANNER_SYSTEM_PROMPT,
        JSON.stringify(brief),
        PlannerOutputSchema,
        1400,
        signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      usedDemo = true;
      plannerOut = runDemoPlanner(brief);
      onEvent({
        stage: 'planner',
        status: 'done',
        message: 'Live AI unavailable — generated deterministic Demo Mode fest plan.',
        time: timestampNow(),
      });
    }
  } else {
    await pauseMs(180, signal);
    plannerOut = runDemoPlanner(brief);
  }

  onEvent({
    stage: 'planner',
    status: 'done',
    message: `Generated ${plannerOut.runSheet.length} run-sheet blocks, ${plannerOut.permissions.length} campus approvals, and ${plannerOut.sponsors.length} sponsor tiers.`,
    time: timestampNow(),
  });

  onEvent({
    stage: 'coordinator',
    status: 'running',
    message:
      'Stage 2 Volunteer Coordinator scheduling student teams across venues and shifts...',
    time: timestampNow(),
  });

  let coordinatorOut: CoordinatorAgentOutput;
  if (!usedDemo) {
    try {
      coordinatorOut = await callFestAgentJson(
        config,
        COORDINATOR_SYSTEM_PROMPT,
        JSON.stringify({ brief, planner: plannerOut }),
        CoordinatorOutputSchema,
        1200,
        signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      usedDemo = true;
      coordinatorOut = runDemoCoordinator(brief, plannerOut);
    }
  } else {
    await pauseMs(180, signal);
    coordinatorOut = runDemoCoordinator(brief, plannerOut);
  }

  onEvent({
    stage: 'coordinator',
    status: 'done',
    message: `Assigned ${coordinatorOut.volunteerTeams.length} student volunteer shifts with handoff briefing.`,
    time: timestampNow(),
  });

  return hydrateState(brief, plannerOut, coordinatorOut, usedDemo);
}
