import { describe, expect, it } from "vitest";
import { RateLimiter } from "./rate-limit";

describe("RateLimiter", () => {
  it("allows up to the limit then blocks until the window resets", () => {
    let now = 0;
    const limiter = new RateLimiter({ limit: 2, windowMs: 1000, now: () => now });

    expect(limiter.check("user").allowed).toBe(true);
    expect(limiter.check("user").allowed).toBe(true);
    const blocked = limiter.check("user");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);

    now = 1001;
    expect(limiter.check("user").allowed).toBe(true);
  });
});
