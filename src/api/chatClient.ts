import type { EventBrief, StreamEvent, UtsavPlan } from '../features/chat/types';
import {
  buildDefaultPlan,
  extractContextFromText,
  getNextFollowUpQuestion,
} from '../lib/utsav-math';
import { StreamEventSchema } from '../lib/validators';

export interface StreamChatParams {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context?: Partial<EventBrief>;
  signal?: AbortSignal;
  onToken: (chunk: string) => void;
  onPlan: (plan: UtsavPlan) => void;
}

async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

async function streamLocalFallback(params: StreamChatParams): Promise<void> {
  const lastUser =
    [...params.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const merged = extractContextFromText(lastUser, params.context ?? {});
  const followUp = getNextFollowUpQuestion(merged);
  const plan = buildDefaultPlan(merged);

  const reply =
    followUp && !/\bplan\b|\bguest\b|\bunder\b/i.test(lastUser)
      ? `${followUp}\n\nMeanwhile, I have prepared a starter ${plan.brief.title} draft in your plan panel.`
      : `${plan.summary}\n\nYour timeline, ₹${plan.brief.budgetInr.toLocaleString('en-IN')} budget split, ${plan.brief.dietaryStyle} menu ideas, and WhatsApp invitation are ready in the plan panel.`;

  const words = reply.split(/(\s+)/);
  for (const word of words) {
    if (params.signal?.aborted) return;
    if (word) params.onToken(word);
    await sleep(12, params.signal);
  }
  params.onPlan(plan);
}

/** Streams assistant tokens and updated UtsavPlan from /api/chat with 1 retry and offline fallback. */
export async function streamChatReply(params: StreamChatParams): Promise<void> {
  let attempt = 0;
  let lastError: Error | null = null;

  while (attempt < 2) {
    attempt += 1;
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: params.signal,
        body: JSON.stringify({
          messages: params.messages,
          context: params.context,
        }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        if (
          response.status >= 400 &&
          response.status < 500 &&
          response.status !== 429
        ) {
          throw new Error(
            errPayload.error || 'Please check your message and try again.'
          );
        }
        throw new Error(errPayload.error || `Server error (${response.status})`);
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const rawJson = JSON.parse(trimmed) as unknown;
          const parsed = StreamEventSchema.safeParse(rawJson);
          if (!parsed.success) continue;
          const ev: StreamEvent = parsed.data;
          if (ev.type === 'token' && ev.text) {
            params.onToken(ev.text);
          } else if (ev.type === 'plan' && ev.plan) {
            params.onPlan(ev.plan);
          } else if (ev.type === 'error') {
            throw new Error(ev.message || 'Unable to stream response.');
          }
        }
      }
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      lastError = err instanceof Error ? err : new Error('Network error');
      if (attempt < 2) {
        await sleep(250, params.signal);
      }
    }
  }

  // In local Vite dev (where /api/chat serverless function is not running), fall back gracefully
  if (lastError && /404|Failed to fetch|Network/i.test(lastError.message)) {
    await streamLocalFallback(params);
    return;
  }

  throw lastError ?? new Error('Unable to reach Shubh Utsav assistant.');
}
