import { z } from 'zod';
import { buildCacheKey, getUpstashCache, setUpstashCache } from '../src/lib/cache';
import { SlidingWindowRateLimiter } from '../src/lib/rate-limit';

/**
 * Server-side AI proxy for Vercel / Netlify / Node serverless deployment.
 * Keeps API keys strictly on the server, validates requests with Zod,
 * applies distributed (Upstash Redis) or sliding-window rate limiting, and aborts upstream calls on disconnect.
 */

const UPSTREAM_TIMEOUT_MS = 28000;
const DEFAULT_MAX_OUTPUT_TOKENS = 1200;
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

const ProxyRequestSchema = z.object({
  provider: z.enum(['gemini', 'openai']).default('gemini'),
  model: z.string().trim().min(1).max(80).optional(),
  systemPrompt: z.string().trim().min(1).max(12000),
  userPrompt: z.string().trim().min(1).max(24000),
  temperature: z.number().min(0).max(1).default(0.25),
  maxOutputTokens: z
    .number()
    .int()
    .min(128)
    .max(2048)
    .default(DEFAULT_MAX_OUTPUT_TOKENS),
});

type ProxyRequest = z.infer<typeof ProxyRequestSchema>;

export interface IncomingReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  on?: (event: string, listener: () => void) => void;
}

export interface ServerRes {
  status: (code: number) => ServerRes;
  setHeader?: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

export const agentRateLimiter = new SlidingWindowRateLimiter();

function extractClientIp(req: IncomingReq): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].trim();
  }
  return 'local-client';
}

function sendJson(res: ServerRes, statusCode: number, payload: unknown): void {
  res.setHeader?.('X-Content-Type-Options', 'nosniff');
  res.status(statusCode).json(payload);
}

function parseProxyRequest(
  rawInput: unknown
): { ok: true; data: ProxyRequest } | { ok: false; error: string } {
  let body: unknown = rawInput;
  if (typeof rawInput === 'string') {
    try {
      body = JSON.parse(rawInput);
    } catch {
      return { ok: false, error: 'Invalid JSON request body.' };
    }
  }

  const parsed = ProxyRequestSchema.safeParse(body ?? {});
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'body'}: ${i.message}`)
      .join('; ');
    return { ok: false, error: `Invalid request: ${detail}` };
  }
  return { ok: true, data: parsed.data };
}

async function forwardOpenAI(
  reqData: ProxyRequest,
  signal: AbortSignal
): Promise<{ status: number; body: Record<string, unknown> }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      status: 503,
      body: { error: 'OPENAI_API_KEY is not configured on the server.' },
    };
  }

  const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: reqData.model || DEFAULT_OPENAI_MODEL,
      temperature: reqData.temperature,
      max_tokens: reqData.maxOutputTokens,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: reqData.systemPrompt },
        { role: 'user', content: reqData.userPrompt },
      ],
    }),
  });

  if (!upstream.ok) {
    const txt = await upstream.text();
    return { status: upstream.status, body: { error: txt.slice(0, 300) } };
  }

  const data = (await upstream.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return { status: 200, body: { text: data?.choices?.[0]?.message?.content ?? '' } };
}

async function forwardGemini(
  reqData: ProxyRequest,
  signal: AbortSignal
): Promise<{ status: number; body: Record<string, unknown> }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      status: 503,
      body: { error: 'GEMINI_API_KEY is not configured on the server.' },
    };
  }

  const chosenModel = reqData.model || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    chosenModel
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const upstream = await fetch(endpoint, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: reqData.systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: reqData.userPrompt }] }],
      generationConfig: {
        temperature: reqData.temperature,
        maxOutputTokens: reqData.maxOutputTokens,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!upstream.ok) {
    const txt = await upstream.text();
    return { status: upstream.status, body: { error: txt.slice(0, 300) } };
  }

  const data = (await upstream.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return {
    status: 200,
    body: { text: data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '' },
  };
}

/** Handles GET health check and POST AI completion requests. */
export default async function handler(req: IncomingReq, res: ServerRes): Promise<void> {
  if (req.method === 'GET') {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
    sendJson(res, 200, {
      configured: hasGemini || hasOpenAI,
      defaultProvider: hasGemini ? 'gemini' : hasOpenAI ? 'openai' : null,
      providers: { gemini: hasGemini, openai: hasOpenAI },
      distributedBackend: Boolean(
        process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ),
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const rate = await agentRateLimiter.checkDistributed(extractClientIp(req));
  if (!rate.allowed) {
    res.setHeader?.('Retry-After', String(rate.retryAfterSeconds));
    sendJson(res, 429, {
      error: `Rate limit exceeded. Retry in ${rate.retryAfterSeconds}s.`,
    });
    return;
  }

  const parsed = parseProxyRequest(req.body);
  if (!parsed.ok) {
    sendJson(res, 400, { error: parsed.error });
    return;
  }

  const cacheKey = buildCacheKey(parsed.data);
  const cachedText = await getUpstashCache<string>(cacheKey);
  if (cachedText) {
    sendJson(res, 200, { text: cachedText, cached: true });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  req.on?.('close', () => controller.abort());
  req.on?.('aborted', () => controller.abort());

  try {
    const result =
      parsed.data.provider === 'openai'
        ? await forwardOpenAI(parsed.data, controller.signal)
        : await forwardGemini(parsed.data, controller.signal);

    if (result.status === 200 && typeof result.body.text === 'string') {
      await setUpstashCache(cacheKey, result.body.text);
    }
    sendJson(res, result.status, result.body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream AI request failed.';
    sendJson(res, 502, { error: message });
  } finally {
    clearTimeout(timeout);
  }
}
