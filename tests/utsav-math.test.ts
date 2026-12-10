import { describe, expect, it, vi } from 'vitest';
import handler, { chatRateLimiter } from '../api/chat';
import { streamChatReply } from '../src/api/chatClient';
import { TtlCache, buildCacheKey } from '../src/lib/cache';
import { toErrorMessage } from '../src/lib/errors';
import {
  buildDefaultPlan,
  buildInviteText,
  computeBudgetMetrics,
  computeGuestStats,
  extractContextFromText,
  getNextFollowUpQuestion,
} from '../src/lib/utsav-math';

describe('Shubh Utsav domain math, guest list, budget, invite, and api/chat', () => {
  it('computes guest headcount, confirmed seats, and dietary breakdown', () => {
    const stats = computeGuestStats([
      {
        id: '1',
        name: 'Sharma Family',
        side: 'Bride',
        dietary: 'Veg',
        rsvp: 'confirmed',
        plusOnes: 3,
      },
      {
        id: '2',
        name: 'Jain Relatives',
        side: 'Groom',
        dietary: 'Jain',
        rsvp: 'pending',
        plusOnes: 2,
      },
      {
        id: '3',
        name: 'Declined Guest',
        side: 'Family & Friends',
        dietary: 'Non-Veg',
        rsvp: 'declined',
        plusOnes: 1,
      },
    ]);

    expect(stats.totalHeadcount).toBe(7);
    expect(stats.confirmedHeadcount).toBe(4);
    expect(stats.pendingCount).toBe(1);
    expect(stats.vegCount).toBe(4);
    expect(stats.jainCount).toBe(3);
    expect(stats.nonVegCount).toBe(0);
  });

  it('computes budget allocation and over-budget detection', () => {
    const plan = buildDefaultPlan({
      eventType: 'haldi',
      guests: 150,
      budgetInr: 200000,
      perPlateLimitInr: 500,
    });
    const metrics = computeBudgetMetrics(200000, 150, 500, plan.budgetBreakdown);
    expect(metrics.cateringTotalInr).toBe(75000);
    expect(metrics.totalAllocatedInr).toBeLessThanOrEqual(200500);
    expect(metrics.isOverBudget).toBe(false);

    const over = computeBudgetMetrics(50000, 150, 500, plan.budgetBreakdown);
    expect(over.isOverBudget).toBe(true);
  });

  it('generates formatted Indian family invite text', () => {
    const invite = buildInviteText({
      hostNames: 'The Joshi Family',
      eventTitle: 'Haldi Ceremony',
      date: '2026-12-20',
      venue: 'Lotus Courtyard, Pune',
      dressCode: 'Marigold Yellow',
      rsvpContact: '+91 98000 00000',
    });
    expect(invite).toContain('Shubh Utsav Invitation');
    expect(invite).toContain('The Joshi Family');
    expect(invite).toContain('Haldi Ceremony');
    expect(invite).toContain('Marigold Yellow');
  });

  it('extracts event details and suggests follow-up questions', () => {
    const ctx = extractContextFromText(
      'Plan a haldi in Udaipur for 150 guests under ₹500/plate budget 2 lakh',
      {}
    );
    expect(ctx.eventType).toBe('haldi');
    expect(ctx.city).toBe('Udaipur');
    expect(ctx.guests).toBe(150);
    expect(ctx.perPlateLimitInr).toBe(500);
    expect(ctx.budgetInr).toBe(200000);

    expect(getNextFollowUpQuestion({})).toContain('Haldi');
    expect(getNextFollowUpQuestion({ eventType: 'sangeet' })).toContain('city');
  });

  it('validates input and streams NDJSON events from api/chat', async () => {
    chatRateLimiter.reset();
    const chunks: string[] = [];
    let statusCode = 0;
    let jsonPayload: unknown = null;

    const makeRes = () => ({
      status(code: number) {
        statusCode = code;
        return this;
      },
      setHeader() {},
      write(chunk: string) {
        chunks.push(chunk);
        return true;
      },
      end() {},
      json(payload: unknown) {
        jsonPayload = payload;
      },
    });

    await handler({ method: 'GET', headers: {} }, makeRes());
    expect(statusCode).toBe(405);

    await handler({ method: 'POST', headers: {}, body: { messages: [] } }, makeRes());
    expect(statusCode).toBe(400);
    expect(jsonPayload).toBeTruthy();

    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '127.0.0.1' },
        body: {
          messages: [{ role: 'user', content: 'Plan a haldi for 150 guests' }],
        },
      },
      makeRes()
    );
    expect(statusCode).toBe(200);
    const joined = chunks.join('');
    expect(joined).toContain('"type":"token"');
    expect(joined).toContain('"type":"plan"');
    expect(joined).toContain('"type":"done"');
  });

  it('streams chatClient NDJSON tokens, caches keys, and formats errors', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode('{"type":"token","text":"Namaste "}\n{"type":"done"}\n')
        );
        controller.close();
      },
    });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(stream, { status: 200 })
    );

    let out = '';
    await streamChatReply({
      messages: [{ role: 'user', content: 'Plan a puja' }],
      onToken: (t) => {
        out += t;
      },
      onPlan: () => {},
    });
    expect(out).toBe('Namaste ');

    const cache = new TtlCache<number>(1000, 5);
    const key = buildCacheKey({ event: 'puja' });
    cache.set(key, 42);
    expect(cache.get(key)).toBe(42);
    expect(toErrorMessage(new Error('Network down'), 'Fallback')).toBe('Network down');

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Failed to fetch'));
    let fallbackOut = '';
    await streamChatReply({
      messages: [{ role: 'user', content: 'Plan a haldi for 100 guests' }],
      onToken: (t) => {
        fallbackOut += t;
      },
      onPlan: () => {},
    });
    expect(fallbackOut.length).toBeGreaterThan(10);
  });
});
