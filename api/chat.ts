import type { EventBrief, UtsavPlan } from '../src/features/chat/types';
import { SlidingWindowRateLimiter } from '../src/lib/rate-limit';
import {
  buildDefaultPlan,
  extractContextFromText,
  getNextFollowUpQuestion,
} from '../src/lib/utsav-math';
import { ChatRequestSchema } from '../src/lib/validators';

interface VercelRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  setHeader: (name: string, value: string) => void;
  write: (chunk: string) => boolean;
  end: (data?: string) => void;
  json: (payload: unknown) => void;
}

export const chatRateLimiter = new SlidingWindowRateLimiter(20, 60_000);

function getClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  return raw?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
}

async function generateLiveText(
  prompt: string,
  signal: AbortSignal
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: 'You are Shubh Utsav, a warm and practical Indian family event planner. Help with Haldi, Mehendi, Sangeet, Weddings, Pujas, budgets in ₹, veg/Jain menus, guest lists, and invites. Keep replies concise (under 110 words) and actionable.',
              },
            ],
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 320 },
        }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text;
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`,
      },
      signal,
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.4,
        max_tokens: 320,
        messages: [
          {
            role: 'system',
            content:
              'You are Shubh Utsav, a warm Indian family event planner. Keep replies concise (under 110 words) with INR ₹ estimates.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return text;
    }
  }

  return null;
}

function buildOfflineReply(
  userMessage: string,
  nextCtx: Partial<EventBrief>,
  plan: UtsavPlan | null
): string {
  const followUp = getNextFollowUpQuestion(nextCtx);
  if (followUp && !/\bunder\b|\bplan a\b|\bguest list\b/i.test(userMessage)) {
    return followUp;
  }
  const activePlan = plan ?? buildDefaultPlan(nextCtx);
  return [
    `${activePlan.summary}`,
    `I have updated your Shubh Utsav plan panel with a ${activePlan.timeline.length}-step ritual timeline, ₹${activePlan.brief.budgetInr.toLocaleString('en-IN')} budget split, ${activePlan.brief.dietaryStyle} menu ideas (₹${activePlan.brief.perPlateLimitInr}/plate), and a ready-to-copy family invite.`,
    followUp
      ? `Next detail to refine: ${followUp}`
      : 'Open any tab in the plan panel to customize guests, budget, or the invitation.',
  ].join('\n\n');
}

/** Vercel serverless streaming chat handler with Zod validation, rate limiting, and server-side AI keys. */
export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const clientIp = getClientIp(req);
  const limit = await chatRateLimiter.check(clientIp);
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));
  if (!limit.allowed) {
    res.status(429).json({
      error: 'Too many requests. Please wait a moment before sending another message.',
    });
    return;
  }

  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid chat request.',
      details: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  const { messages, context } = parsed.data;
  const lastUserMsg =
    [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const mergedCtx = extractContextFromText(lastUserMsg, context ?? {});
  const shouldBuildPlan =
    Boolean(mergedCtx.eventType) ||
    Boolean(mergedCtx.guests) ||
    Boolean(mergedCtx.perPlateLimitInr) ||
    messages.length >= 2;
  const generatedPlan = shouldBuildPlan ? buildDefaultPlan(mergedCtx) : null;

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 20_000);
  let replyText: string | null;
  try {
    const prompt = messages.map((m) => `${m.role}: ${m.content}`).join('\n');
    replyText = await generateLiveText(prompt, ctrl.signal);
  } catch {
    replyText = null;
  } finally {
    clearTimeout(timeout);
  }

  const finalText =
    replyText ?? buildOfflineReply(lastUserMsg, mergedCtx, generatedPlan);

  res.status(200);
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');

  const words = finalText.split(/(\s+)/);
  for (const word of words) {
    if (!word) continue;
    res.write(`${JSON.stringify({ type: 'token', text: word })}\n`);
  }

  if (generatedPlan) {
    res.write(`${JSON.stringify({ type: 'plan', plan: generatedPlan })}\n`);
  }
  res.write(`${JSON.stringify({ type: 'done' })}\n`);
  res.end();
}
