import {
  CoordinatorOutputSchema,
  CriticOutputSchema,
  PlannerOutputSchema,
  validateFestBrief,
} from '../../lib/validators';
import {
  auditAndAutoRepairPlan,
  runDemoCoordinator,
  runDemoPlanner,
} from './backupEngine';
import { callFestAgentJson } from './llmClient';
import {
  COORDINATOR_SYSTEM_PROMPT,
  CRITIC_SYSTEM_PROMPT,
  formatDelimitedBrief,
  PLANNER_SYSTEM_PROMPT,
} from './prompts';
import type {
  AgentReviewFix,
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
  reviews: AgentReviewFix[],
  healthScore: number,
  usedDemoFallback: boolean,
  lastChangeNote?: string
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
    reviews,
    healthScore,
    lastChangeNote,
    usedDemoFallback,
  };
}

/**
 * Executes the full FestFlow pipeline:
 * Stage 1 (Planner, T=0.25) -> Stage 2 (Coordinator, T=0.25) -> Independent Critic (T=0.65 / alternate model) + auto-fix.
 */
export async function runFestPipeline(
  brief: FestBrief,
  config: PipelineConfig,
  onEvent: (event: PipelineEvent) => void,
  signal?: AbortSignal
): Promise<FestPlanState> {
  validateFestBrief(brief);

  let usedDemo = config.mode === 'demo_backup';
  const safeBriefPrompt = formatDelimitedBrief(brief);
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
        safeBriefPrompt,
        PlannerOutputSchema,
        1400,
        signal,
        { temperature: 0.25 }
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      usedDemo = true;
      plannerOut = runDemoPlanner(brief);
    }
  } else {
    await pauseMs(120, signal);
    plannerOut = runDemoPlanner(brief);
  }

  onEvent({
    stage: 'planner',
    status: 'done',
    message: `Drafted ${plannerOut.runSheet.length} run-sheet slots, ${plannerOut.permissions.length} NOCs & ${plannerOut.sponsors.length} sponsors.`,
    time: timestampNow(),
  });

  onEvent({
    stage: 'coordinator',
    status: 'running',
    message: 'Stage 2 Volunteer Coordinator scheduling student teams across venues...',
    time: timestampNow(),
  });

  let coordinatorOut: CoordinatorAgentOutput;
  if (!usedDemo) {
    try {
      coordinatorOut = await callFestAgentJson(
        config,
        COORDINATOR_SYSTEM_PROMPT,
        `${safeBriefPrompt}\n\nSTAGE_1_PLANNER_OUTPUT:\n${JSON.stringify(plannerOut)}`,
        CoordinatorOutputSchema,
        1200,
        signal,
        { temperature: 0.25 }
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      usedDemo = true;
      coordinatorOut = runDemoCoordinator(brief, plannerOut);
    }
  } else {
    await pauseMs(120, signal);
    coordinatorOut = runDemoCoordinator(brief, plannerOut);
  }

  onEvent({
    stage: 'coordinator',
    status: 'done',
    message: `Scheduled ${coordinatorOut.volunteerTeams.length} student volunteer shifts.`,
    time: timestampNow(),
  });

  // Independent Critic / Devil's Advocate pass (higher temp 0.65 & alternate provider when live)
  onEvent({
    stage: 'critic',
    status: 'running',
    message:
      'Independent Critic (T=0.65) auditing for venue clashes, missing NOCs & staffing gaps...',
    time: timestampNow(),
  });

  const repaired = auditAndAutoRepairPlan(brief, plannerOut, coordinatorOut);
  const reviews = [...repaired.reviews];

  if (!usedDemo) {
    try {
      const criticRes = await callFestAgentJson(
        config,
        CRITIC_SYSTEM_PROMPT,
        `${safeBriefPrompt}\n\nDRAFT_PLAN:\n${JSON.stringify({ planner: repaired.planner, coordinator: repaired.coordinator })}`,
        CriticOutputSchema,
        700,
        signal,
        { temperature: 0.65, preferAlternateProvider: true }
      );
      criticRes.issues.slice(0, 3).forEach((issue, idx) => {
        reviews.push({
          id: `live-critic-${idx}`,
          stage: issue.targetArea === 'volunteers' ? 'coordinator' : 'planner',
          severity: issue.severity,
          critique: issue.critique,
          beforeSummary: `Initial draft (${issue.targetArea})`,
          afterSummary: issue.fixAction,
          resolved: criticRes.verdict === 'pass' || issue.severity === 'minor',
        });
      });
    } catch {
      // Deterministic audit reviews already guarantee safety
    }
  } else {
    await pauseMs(100, signal);
  }

  onEvent({
    stage: 'critic',
    status: 'done',
    message: `Audit complete: ${reviews.length} catch & fix item(s) logged (Health Score: ${repaired.healthScore}/100).`,
    time: timestampNow(),
  });

  return hydrateState(
    brief,
    repaired.planner,
    repaired.coordinator,
    reviews,
    repaired.healthScore,
    usedDemo
  );
}

/**
 * Targeted "What changed?" replanning flow (e.g., "Main auditorium cancelled", "Budget cut 20%")
 * that updates only affected slices and appends visible Before -> After audit diffs.
 */
export async function replanOnFestChange(
  currentState: FestPlanState,
  changeText: string,
  config: PipelineConfig,
  onEvent: (event: PipelineEvent) => void,
  signal?: AbortSignal
): Promise<FestPlanState> {
  const lower = changeText.toLowerCase();
  const nextBrief: FestBrief = {
    ...currentState.brief,
    venues: [...currentState.brief.venues],
  };
  const changeNotes: AgentReviewFix[] = [];

  if (lower.includes('budget') && (lower.includes('cut') || lower.includes('20'))) {
    const oldBudget = nextBrief.budgetInr;
    nextBrief.budgetInr = Math.max(10000, Math.round(oldBudget * 0.8));
    changeNotes.push({
      id: `replan-budget-${Date.now()}`,
      stage: 'planner',
      severity: 'major',
      critique: `Budget reduced by 20% in response to "${changeText}".`,
      beforeSummary: `Budget ₹${oldBudget.toLocaleString('en-IN')}`,
      afterSummary: `Re-allocated to ₹${nextBrief.budgetInr.toLocaleString('en-IN')} + re-balanced sponsor targets`,
      resolved: true,
    });
  }

  if (
    lower.includes('auditorium') ||
    lower.includes('venue') ||
    lower.includes('cancel')
  ) {
    const removed = nextBrief.venues[0] || 'Main Auditorium';
    const backupVenue = nextBrief.venues[1] || 'Seminar Complex Hall B';
    nextBrief.venues = [
      backupVenue,
      ...nextBrief.venues.slice(1).filter((v) => v !== backupVenue),
      'Campus Open Quad',
    ];
    changeNotes.push({
      id: `replan-venue-${Date.now()}`,
      stage: 'planner',
      severity: 'critical',
      critique: `Primary venue "${removed}" unavailable ("${changeText}").`,
      beforeSummary: `Plenary & main sessions booked at ${removed}`,
      afterSummary: `Re-routed sessions & volunteer shifts to ${backupVenue}`,
      resolved: true,
    });
  }

  if (lower.includes('double') || lower.includes('2x') || lower.includes('footfall')) {
    const oldFoot = nextBrief.expectedFootfall;
    nextBrief.expectedFootfall = oldFoot * 2;
    nextBrief.campusReach = Math.round(nextBrief.campusReach * 1.5);
    changeNotes.push({
      id: `replan-footfall-${Date.now()}`,
      stage: 'coordinator',
      severity: 'major',
      critique: `Expected crowd scaled 2x ("${changeText}").`,
      beforeSummary: `${oldFoot} expected attendees`,
      afterSummary: `${nextBrief.expectedFootfall} capacity + scaled Registration & Security coverage`,
      resolved: true,
    });
  }

  if (changeNotes.length === 0) {
    nextBrief.notes = `${nextBrief.notes}\nUpdate: ${changeText}`.trim();
    changeNotes.push({
      id: `replan-custom-${Date.now()}`,
      stage: 'planner',
      severity: 'minor',
      critique: `Applied organizer change directive: "${changeText}".`,
      beforeSummary: 'Original brief constraints',
      afterSummary: 'Updated brief + re-verified run sheet and shift rosters',
      resolved: true,
    });
  }

  const nextState = await runFestPipeline(nextBrief, config, onEvent, signal);
  return {
    ...nextState,
    reviews: [...changeNotes, ...nextState.reviews],
    lastChangeNote: changeText,
  };
}
