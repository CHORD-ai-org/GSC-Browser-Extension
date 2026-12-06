import { describe, expect, it } from 'vitest';
import { TokenBucket } from '../../src/auto/limiter.ts';

describe('token bucket', () => {
  it('allows ten per minute and refills', () => {
    let now = 0;
    const bucket = new TokenBucket(10, 60_000, () => now);
    for (let i = 0; i < 10; i++) expect(bucket.take()).toBe(true);
    expect(bucket.take()).toBe(false);

    now = 6000;
    expect(bucket.take()).toBe(true);
  });

  it('holds a Retry-After pause', () => {
    let now = 0;
    const bucket = new TokenBucket(10, 60_000, () => now);
    bucket.pause(30);
    expect(bucket.take()).toBe(false);
    expect(bucket.retryAfterSeconds()).toBe(30);

    now = 30_000;
    expect(bucket.take()).toBe(true);
  });
});
