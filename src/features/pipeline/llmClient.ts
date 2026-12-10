import type { z } from 'zod';
import { buildCacheKey, TtlCache } from '../../lib/cache';
import {
  AllProvidersFailedError,
  ProviderError,
  TimeoutError,
  toErrorMessage,
} from '../../lib/errors';
import type { PipelineConfig } from './types';

export { AllProvidersFailedError };

const REQUEST_TIMEOUT_MS = 30000;
const MAX_API_RETRIES = 1;
const MAX_JSON_RETRIES = 1;
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

const llmCache = new TtlCache<unknown>();

/** Clears the in-memory Shubh Utsav LLM response cache. */
export function clearLlmCache(): void {
  llmCache.clear();
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first !== -1 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
}

async function fetchCompletion(
  provider: 'gemini' | 'openai',
  model: string,
  systemPrompt: string,
  userPrompt: string,
  maxOutputTokens: number,
  temperature: number,
  outerSignal?: AbortSignal
): Promise<string> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_API_RETRIES; attempt++) {
    if (outerSignal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    const onAbort = (): void => ctrl.abort();
    outerSignal?.addEventListener('abort', onAbort, { once: true });

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          model,
          systemPrompt,
          userPrompt,
          temperature,
          maxOutputTokens,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new ProviderError(
          provider,
          errText.slice(0, 200) || `${provider} returned HTTP ${response.status}`,
          response.status
        );
      }

      const payload = (await response.json()) as { text?: string; error?: string };
      if (!payload?.text) {
        throw new ProviderError(provider, payload?.error || 'Empty AI response.');
      }
      return payload.text;
    } catch (err) {
      if (outerSignal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      lastError = isTimeout
        ? new TimeoutError(provider, REQUEST_TIMEOUT_MS)
        : err instanceof Error
          ? err
          : new ProviderError(provider, toErrorMessage(err));
    } finally {
      clearTimeout(timer);
      outerSignal?.removeEventListener('abort', onAbort);
    }
  }

  throw lastError ?? new ProviderError(provider, 'Request failed after retries.');
}

async function callProviderWithZod<T>(
  provider: 'gemini' | 'openai',
  model: string,
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>,
  maxOutputTokens: number,
  temperature: number,
  outerSignal?: AbortSignal
): Promise<T> {
  let promptToSend = userPrompt;

  for (let jsonTry = 0; jsonTry <= MAX_JSON_RETRIES; jsonTry++) {
    const rawText = await fetchCompletion(
      provider,
      model,
      systemPrompt,
      promptToSend,
      maxOutputTokens,
      temperature,
      outerSignal
    );

    try {
      const parsed: unknown = JSON.parse(extractJsonText(rawText));
      const checked = schema.safeParse(parsed);
      if (checked.success) return checked.data;
      const issueMsg = checked.error.issues.map((i) => i.message).join('; ');
      if (jsonTry < MAX_JSON_RETRIES) {
        promptToSend = `${userPrompt}\n\nPrevious JSON failed schema check (${issueMsg}). Reply with valid JSON only.`;
        continue;
      }
      throw new ProviderError(provider, `Schema validation failed: ${issueMsg}`);
    } catch (err) {
      if (jsonTry < MAX_JSON_RETRIES) {
        promptToSend = `${userPrompt}\n\nPrevious reply was not valid JSON. Reply with valid JSON only.`;
        continue;
      }
      throw err instanceof Error
        ? err
        : new ProviderError(provider, 'Invalid JSON output.');
    }
  }

  throw new ProviderError(provider, 'Unable to parse agent output.');
}

/** Calls live Gemini/OpenAI proxy with TTL caching, Zod schema checks, temperature isolation, and fallback. */
export async function callFestAgentJson<T>(
  config: PipelineConfig,
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>,
  maxOutputTokens = 1400,
  signal?: AbortSignal,
  options?: { temperature?: number; preferAlternateProvider?: boolean }
): Promise<T> {
  const temperature = options?.temperature ?? 0.25;
  const basePrimary = config.provider;
  const baseBackup: 'gemini' | 'openai' =
    basePrimary === 'gemini' ? 'openai' : 'gemini';
  const primary = options?.preferAlternateProvider ? baseBackup : basePrimary;
  const backup: 'gemini' | 'openai' = primary === 'gemini' ? 'openai' : 'gemini';
  const primaryModel =
    !options?.preferAlternateProvider && config.model
      ? config.model
      : primary === 'gemini'
        ? DEFAULT_GEMINI_MODEL
        : DEFAULT_OPENAI_MODEL;
  const backupModel = backup === 'gemini' ? DEFAULT_GEMINI_MODEL : DEFAULT_OPENAI_MODEL;

  const key = buildCacheKey({
    primary,
    primaryModel,
    systemPrompt,
    userPrompt,
    temperature,
    maxOutputTokens,
  });
  const cached = llmCache.get(key);
  if (cached !== undefined) {
    const valid = schema.safeParse(cached);
    if (valid.success) return valid.data;
  }

  try {
    const result = await callProviderWithZod(
      primary,
      primaryModel,
      systemPrompt,
      userPrompt,
      schema,
      maxOutputTokens,
      temperature,
      signal
    );
    llmCache.set(key, result);
    return result;
  } catch (primaryErr) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    try {
      const backupRes = await callProviderWithZod(
        backup,
        backupModel,
        systemPrompt,
        userPrompt,
        schema,
        maxOutputTokens,
        temperature,
        signal
      );
      llmCache.set(key, backupRes);
      return backupRes;
    } catch (backupErr) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      throw new AllProvidersFailedError(
        `${primary}: ${toErrorMessage(primaryErr)} | ${backup}: ${toErrorMessage(backupErr)}`
      );
    }
  }
}
