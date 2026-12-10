/**
 * Rate limiter with optional Upstash Redis REST support for distributed serverless deployments
 * and automatic in-memory sliding-window fallback.
 */

export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_MAX_REQUESTS = 30;

interface Bucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  backend?: 'upstash' | 'memory';
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs = RATE_LIMIT_WINDOW_MS, maxRequests = RATE_LIMIT_MAX_REQUESTS) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  /** Checks and records a request for the given client key in memory. */
  public check(clientKey: string, now = Date.now()): RateLimitResult {
    const cutoff = now - this.windowMs;
    const bucket = this.buckets.get(clientKey) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= this.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      this.buckets.set(clientKey, bucket);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        backend: 'memory',
      };
    }

    bucket.timestamps.push(now);
    this.buckets.set(clientKey, bucket);
    return {
      allowed: true,
      remaining: this.maxRequests - bucket.timestamps.length,
      retryAfterSeconds: 0,
      backend: 'memory',
    };
  }

  /** Uses Upstash Redis REST sliding counter when configured, otherwise falls back to in-memory limiter. */
  public async checkDistributed(clientKey: string): Promise<RateLimitResult> {
    const restUrl = process.env.UPSTASH_REDIS_REST_URL;
    const restToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!restUrl || !restToken) {
      return this.check(clientKey);
    }

    try {
      const windowSec = Math.max(1, Math.ceil(this.windowMs / 1000));
      const redisKey = `shubh-utsav:rl:${clientKey}`;
      const res = await fetch(`${restUrl.replace(/\/$/, '')}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${restToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', redisKey],
          ['EXPIRE', redisKey, windowSec, 'NX'],
          ['TTL', redisKey],
        ]),
      });

      if (!res.ok) return this.check(clientKey);
      const data = (await res.json()) as Array<{ result?: number }>;
      const count = Number(data?.[0]?.result ?? 1);
      const ttl = Math.max(1, Number(data?.[2]?.result ?? windowSec));
      if (count > this.maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: ttl,
          backend: 'upstash',
        };
      }
      return {
        allowed: true,
        remaining: Math.max(0, this.maxRequests - count),
        retryAfterSeconds: 0,
        backend: 'upstash',
      };
    } catch {
      return this.check(clientKey);
    }
  }

  /** Resets all tracked in-memory rate-limit buckets. */
  public reset(): void {
    this.buckets.clear();
  }
}
