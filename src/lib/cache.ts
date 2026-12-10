/**
 * Lightweight in-memory TTL cache with bounded capacity + optional Upstash Redis REST helpers.
 */

export const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(ttlMs = DEFAULT_CACHE_TTL_MS, maxEntries = MAX_CACHE_ENTRIES) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  /** Retrieves a cached entry if present and unexpired. */
  public get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  /** Stores a value with TTL expiration and evicts oldest entry if full. */
  public set(key: string, value: T): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  /** Clears all cached entries. */
  public clear(): void {
    this.store.clear();
  }

  /** Returns active entry count (after pruning expired entries). */
  public size(): number {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
    return this.store.size;
  }
}

/** Builds a deterministic cache key from structured request parts. */
export function buildCacheKey(parts: unknown): string {
  return JSON.stringify(parts);
}

/** Fetches a JSON value from Upstash Redis REST cache if configured on the server. */
export async function getUpstashCache<T>(key: string): Promise<T | undefined> {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!restUrl || !restToken) return undefined;

  try {
    const res = await fetch(
      `${restUrl.replace(/\/$/, '')}/get/${encodeURIComponent(`shubh-utsav:cache:${key}`)}`,
      { headers: { Authorization: `Bearer ${restToken}` } }
    );
    if (!res.ok) return undefined;
    const data = (await res.json()) as { result?: string | null };
    if (!data?.result) return undefined;
    return JSON.parse(data.result) as T;
  } catch {
    return undefined;
  }
}

/** Writes a JSON value to Upstash Redis REST cache with TTL seconds if configured on the server. */
export async function setUpstashCache(
  key: string,
  value: unknown,
  ttlSeconds = 300
): Promise<void> {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!restUrl || !restToken) return;

  try {
    await fetch(`${restUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${restToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['SET', `shubh-utsav:cache:${key}`, JSON.stringify(value), 'EX', ttlSeconds],
      ]),
    });
  } catch {
    // Ignore transient Redis cache errors
  }
}
