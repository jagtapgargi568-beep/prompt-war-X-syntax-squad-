import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { agentRateLimiter } from '../api/agent';
import {
  AllProvidersFailedError,
  callFestAgentJson,
  clearLlmCache,
} from '../src/features/pipeline/llmClient';
import { runFestPipeline } from '../src/features/pipeline/orchestrator';
import { FEST_PRESETS } from '../src/features/pipeline/prompts';
import { CoordinatorOutputSchema, PlannerOutputSchema } from '../src/lib/validators';

function makeMockRes(): {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  res: {
    status: (code: number) => {
      setHeader: (n: string, v: string) => void;
      json: (p: unknown) => void;
    };
    setHeader: (n: string, v: string) => void;
    json: (p: unknown) => void;
  };
} {
  const state = {
    statusCode: 0,
    headers: {} as Record<string, string>,
    body: null as unknown,
  };
  const res = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    setHeader(name: string, val: string) {
      state.headers[name] = val;
    },
    json(payload: unknown) {
      state.body = payload;
    },
  };
  return {
    get statusCode() {
      return state.statusCode;
    },
    get headers() {
      return state.headers;
    },
    get body() {
      return state.body;
    },
    res,
  };
}

describe('FestFlow 2-stage AI pipeline, fallback, and /api/agent', () => {
  beforeEach(() => {
    clearLlmCache();
    agentRateLimiter.reset();
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('handles GET health, 405, 400 validation, and 503 missing keys on /api/agent', async () => {
    const getRes = makeMockRes();
    await handler({ method: 'GET' }, getRes.res);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body).toEqual({
      configured: false,
      defaultProvider: null,
      distributedBackend: false,
      providers: { gemini: false, openai: false },
    });

    const badRes = makeMockRes();
    await handler({ method: 'POST', body: '{bad-json' }, badRes.res);
    expect(badRes.statusCode).toBe(400);

    const noKeyRes = makeMockRes();
    await handler(
      {
        method: 'POST',
        body: { provider: 'gemini', systemPrompt: 'sys', userPrompt: 'usr' },
      },
      noKeyRes.res
    );
    expect(noKeyRes.statusCode).toBe(503);
    expect(noKeyRes.headers['X-Content-Type-Options']).toBe('nosniff');
  });

  it('executes live Stage 1 -> Stage 2 AI pipeline and falls back cleanly on outage', async () => {
    const brief = FEST_PRESETS[0].brief;
    const validPlanner = {
      summary: 'Planner OK',
      runSheet: [
        {
          start: '09:00',
          end: '10:00',
          title: 'Check-In',
          track: 'Ops',
          venue: 'Main Auditorium',
          ownerTeam: 'Registration Desk',
          notes: 'IDs',
        },
        {
          start: '10:15',
          end: '12:00',
          title: 'Opening',
          track: 'Plenary',
          venue: 'Main Auditorium',
          ownerTeam: 'Tech & AV',
          notes: 'Keynote',
        },
        {
          start: '13:00',
          end: '17:00',
          title: 'Build Sprint',
          track: 'Hacking',
          venue: 'Innovation Lab 2',
          ownerTeam: 'Sponsor Liaison',
          notes: 'Mentors',
        },
      ],
      permissions: [
        { authority: 'Dean', requirement: 'Overnight NOC', deadline: brief.date },
        { authority: 'Security', requirement: 'Gate List', deadline: brief.date },
      ],
      sponsors: [
        {
          name: 'NovaCloud',
          tier: 'Title',
          amountInr: 100000,
          deliverables: ['Banner'],
          status: 'confirmed',
          pointOfContact: 'Meera',
        },
        {
          name: 'DevTools',
          tier: 'Gold',
          amountInr: 50000,
          deliverables: ['Booth'],
          status: 'paid',
          pointOfContact: 'Rohan',
        },
      ],
    };

    const validCoordinator = {
      summary: 'Coordinator OK',
      volunteerTeams: [
        {
          memberName: 'Aarav',
          role: 'Lead',
          team: 'Registration Desk',
          venue: 'Main Auditorium',
          shiftStart: '08:30',
          shiftEnd: '12:00',
          linkedSlotTitle: 'Check-In',
        },
        {
          memberName: 'Diya',
          role: 'AV Lead',
          team: 'Tech & AV',
          venue: 'Main Auditorium',
          shiftStart: '09:30',
          shiftEnd: '13:00',
          linkedSlotTitle: 'Opening',
        },
        {
          memberName: 'Ishita',
          role: 'Booth Lead',
          team: 'Sponsor Liaison',
          venue: 'Innovation Lab 2',
          shiftStart: '12:30',
          shiftEnd: '17:30',
          linkedSlotTitle: 'Build Sprint',
        },
        {
          memberName: 'Kabir',
          role: 'Gate NOC',
          team: 'Permissions & Security',
          venue: 'Main Auditorium',
          shiftStart: '13:00',
          shiftEnd: '18:00',
          linkedSlotTitle: 'Opening',
        },
      ],
      briefingNotes: ['Sync radios 30 mins early', 'Confirm sponsor booth setup'],
    };

    // Malformed JSON on first attempt -> valid planner on retry -> valid coordinator
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ text: 'not json' }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ text: JSON.stringify(validPlanner) }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ text: JSON.stringify(validCoordinator) }),
      });

    vi.stubGlobal('fetch', fetchMock);

    const stageEvents: string[] = [];
    const liveState = await runFestPipeline(
      brief,
      { mode: 'server_live', provider: 'gemini', model: 'gemini-2.5-flash' },
      (e) => stageEvents.push(`${e.stage}:${e.status}`)
    );

    expect(liveState.usedDemoFallback).toBe(false);
    expect(liveState.plannerSummary).toBe('Planner OK');
    expect(liveState.coordinatorSummary).toBe('Coordinator OK');
    expect(stageEvents).toEqual([
      'planner:running',
      'planner:done',
      'coordinator:running',
      'coordinator:done',
      'critic:running',
      'critic:done',
    ]);

    // Validate schemas directly too
    expect(PlannerOutputSchema.safeParse(validPlanner).success).toBe(true);
    expect(CoordinatorOutputSchema.safeParse(validCoordinator).success).toBe(true);

    // Offline / 503 outage triggers AllProvidersFailedError in llmClient and Demo fallback in orchestrator
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 503, text: async () => 'No keys' })
    );

    await expect(
      callFestAgentJson(
        { mode: 'server_live', provider: 'gemini', model: 'gemini-2.5-flash' },
        'sys',
        'uncached-prompt',
        PlannerOutputSchema
      )
    ).rejects.toBeInstanceOf(AllProvidersFailedError);

    const fallbackState = await runFestPipeline(
      FEST_PRESETS[2].brief,
      { mode: 'server_live', provider: 'gemini', model: 'gemini-2.5-flash' },
      () => {}
    );
    expect(fallbackState.usedDemoFallback).toBe(true);
    expect(fallbackState.runSheet.length).toBeGreaterThanOrEqual(4);
    expect(fallbackState.volunteerTeams.length).toBeGreaterThanOrEqual(6);
  });
});
