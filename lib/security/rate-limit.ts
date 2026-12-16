type Hit = { count: number; resetAt: number };

export type RateLimiterOptions = {
  limit: number;
  windowMs: number;
  now?: () => number;
};

export class RateLimiter {
  private hits = new Map<string, Hit>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(options: RateLimiterOptions) {
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.now = options.now ?? Date.now;
  }

  check(key: string): { allowed: boolean; retryAfterSeconds: number } {
    const now = this.now();
    const hit = this.hits.get(key);

    if (!hit || hit.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (hit.count >= this.limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((hit.resetAt - now) / 1000),
      };
    }

    hit.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  reset(key: string): void {
    this.hits.delete(key);
  }
}

export const loginRateLimiter = new RateLimiter({
  limit: 5,
  windowMs: 10 * 60 * 1000,
});

export const scanRateLimiter = new RateLimiter({
  limit: 30,
  windowMs: 10 * 60 * 1000,
});
