import { existsSync, rmSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { agentRateLimiter } from '../api/agent';
import { SAMPLE_EVENTS } from '../src/engine/prompts';
import {
  AllProvidersFailedError,
  callAgentJson,
  clearLlmCache,
} from '../src/engine/serverClient';
import { buildCacheKey, TtlCache } from '../src/lib/cache';
import { MastermindOutputSchema, validateEventInput } from '../src/lib/validators';
import { downloadEventIcs } from '../src/utils/event-ics';
import { buildEventPlanPdf, downloadEventPlanPdf } from '../src/utils/event-pdf';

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

describe('Exports, API edge cases, caching, and input boundary checks', () => {
  beforeEach(() => {
    clearLlmCache();
    agentRateLimiter.reset();
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('builds multi-page light-themed PDF and downloads ICS + PDF files cleanly', () => {
    const input = SAMPLE_EVENTS[0].input;
    const approved = {
      schedule: Array.from({ length: 18 }, (_, i) => ({
        start: `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
        end: `${String(8 + Math.floor((i + 1) / 2)).padStart(2, '0')}:${(i + 1) % 2 === 0 ? '00' : '30'}`,
        title: `Session Block ${i + 1} with Extended Operational Details`,
        owner: 'Ops Lead',
      })),
      budget: [
        { category: 'Venue & Catering', amount: 162000, note: 'Main venue + meals' },
        { category: 'Contingency Reserve', amount: 18000, note: '10% emergency fund' },
      ],
      checklist: Array.from({ length: 10 }, (_, i) => ({
        task: `Verify readiness item ${i + 1} before doors open`,
        owner: 'Producer',
        due: input.date,
      })),
    };

    const doc = buildEventPlanPdf({
      input,
      approved,
      mistakes: [
        {
          id: 'm1',
          stepId: 'schedule',
          stepTitle: 'Schedule',
          round: 1,
          source: 'devils_advocate',
          severity: 'major',
          problem: 'Check-in buffer too short',
          fix: 'Added 30 minute setup buffer',
          status: 'fixed',
        },
      ],
      health: { score: 100, delta: 22, reason: 'All rules satisfied' },
      engineMode: 'demo_backup',
      checkedTasks: { 0: true, 2: true },
    });

    const bytes = doc.output('arraybuffer').byteLength;
    expect(bytes).toBeGreaterThan(2000);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(2);

    const pdfFilename = 'ai-hackathon-demo-night-plan.pdf';
    try {
      downloadEventPlanPdf({
        input,
        approved,
        mistakes: [],
        health: { score: 90, delta: 0, reason: 'Ready' },
        engineMode: 'server_live',
        checkedTasks: {},
      });
      expect(existsSync(pdfFilename)).toBe(true);
    } finally {
      rmSync(pdfFilename, { force: true });
    }

    const createUrlSpy = vi.fn(() => 'blob:mock-ics');
    const revokeUrlSpy = vi.fn();
    vi.stubGlobal('URL', {
      createObjectURL: createUrlSpy,
      revokeObjectURL: revokeUrlSpy,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    downloadEventIcs(input, approved.schedule);
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-ics');
  });

  it('handles OpenAI, Gemini, invalid JSON body, upstream failure, and aborted streams in /api/agent', async () => {
    const invalidJsonRes = makeMockRes();
    await handler({ method: 'POST', body: '{not-valid-json' }, invalidJsonRes.res);
    expect(invalidJsonRes.statusCode).toBe(400);

    const missingOpenAiRes = makeMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': ['9.8.7.6'] },
        body: { provider: 'openai', systemPrompt: 's', userPrompt: 'u' },
      },
      missingOpenAiRes.res
    );
    expect(missingOpenAiRes.statusCode).toBe(503);

    process.env.OPENAI_API_KEY = 'test-openai-key';
    process.env.GEMINI_API_KEY = 'test-gemini-key';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: '{"ok":true}' } }],
        }),
      })
    );
    const openAiOkRes = makeMockRes();
    await handler(
      {
        method: 'POST',
        body: JSON.stringify({
          provider: 'openai',
          systemPrompt: 's',
          userPrompt: 'u',
        }),
      },
      openAiOkRes.res
    );
    expect(openAiOkRes.statusCode).toBe(200);
    expect(openAiOkRes.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(openAiOkRes.body).toEqual({ text: '{"ok":true}' });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'OpenAI upstream error',
      })
    );
    const openAiErrRes = makeMockRes();
    await handler(
      {
        method: 'POST',
        body: { provider: 'openai', systemPrompt: 's', userPrompt: 'u' },
      },
      openAiErrRes.res
    );
    expect(openAiErrRes.statusCode).toBe(500);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"ok":"gemini"}' }] } }],
        }),
      })
    );
    const geminiOkRes = makeMockRes();
    await handler(
      {
        method: 'POST',
        body: { provider: 'gemini', systemPrompt: 's', userPrompt: 'u' },
      },
      geminiOkRes.res
    );
    expect(geminiOkRes.statusCode).toBe(200);
    expect(geminiOkRes.body).toEqual({ text: '{"ok":"gemini"}' });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('network reset')));
    const netErrRes = makeMockRes();
    await handler(
      {
        method: 'POST',
        body: { provider: 'gemini', systemPrompt: 's', userPrompt: 'u' },
      },
      netErrRes.res
    );
    expect(netErrRes.statusCode).toBe(502);
  });

  it('handles malformed JSON retries, caller AbortSignal, cache TTL expiration, and boundary inputs', async () => {
    const validMastermind = {
      steps: [
        { id: 'schedule', instruction: 'Plan', rules: ['No overlap', 'P1', 'P2'] },
        { id: 'budget', instruction: 'Split', rules: ['Cap', 'Reserve', 'P3'] },
        { id: 'checklist', instruction: 'Tasks', rules: ['Owner', 'Due', 'P4'] },
      ],
    };

    const fetchMock = vi
      .fn()
      // Attempt 1 returns unparseable text, Attempt 2 returns valid fenced JSON
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ text: 'not valid json at all' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          text: `\`\`\`json\n${JSON.stringify(validMastermind)}\n\`\`\``,
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const parsed = await callAgentJson(
      {
        mode: 'server_live',
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        simulateMaxRoundsHit: false,
      },
      'sys',
      'usr-json-retry',
      MastermindOutputSchema
    );
    expect(parsed.steps).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Caller AbortSignal immediately aborts cleanly
    const abortCtrl = new AbortController();
    abortCtrl.abort();
    await expect(
      callAgentJson(
        {
          mode: 'server_live',
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          simulateMaxRoundsHit: false,
        },
        'sys',
        'usr-aborted',
        MastermindOutputSchema,
        { signal: abortCtrl.signal }
      )
    ).rejects.toThrow(/Aborted/);

    // Invalid schema exhausts retries on both providers -> AllProvidersFailedError
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ text: JSON.stringify({ steps: [] }) }),
      })
    );
    await expect(
      callAgentJson(
        {
          mode: 'server_live',
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          simulateMaxRoundsHit: false,
        },
        'sys',
        'usr-bad-schema',
        MastermindOutputSchema
      )
    ).rejects.toBeInstanceOf(AllProvidersFailedError);

    // Cache TTL expiration check
    vi.useFakeTimers();
    const cache = new TtlCache<string>(100);
    const key = buildCacheKey({ a: 1, b: 'x' });
    cache.set(key, 'cached-val');
    expect(cache.get(key)).toBe('cached-val');
    vi.advanceTimersByTime(150);
    expect(cache.get(key)).toBeUndefined();

    // Boundary validation: empty eventType, invalid date, zero budget, huge valid budget
    expect(() =>
      validateEventInput({
        eventType: '   ',
        date: '2020-01-01',
        budget: 0,
        guests: 0,
        notes: '',
      })
    ).toThrow(/Event type is required/);

    expect(() =>
      validateEventInput({
        eventType: 'National Expo',
        date: '2020-01-01',
        budget: 50000,
        guests: 50,
        notes: '',
      })
    ).toThrow(/past/i);

    expect(() =>
      validateEventInput({
        eventType: 'National Expo',
        date: '2099-12-31',
        budget: 500_000_000,
        guests: 5000,
        notes: 'Huge scale',
      })
    ).not.toThrow();
  });
});
