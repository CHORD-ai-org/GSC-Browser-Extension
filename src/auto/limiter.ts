export class TokenBucket {
  private tokens: number;
  private last: number;
  private pausedUntil = 0;

  constructor(
    private readonly capacity = 10,
    private readonly windowMs = 60_000,
    private readonly now: () => number = Date.now,
  ) {
    this.tokens = capacity;
    this.last = now();
  }

  private refill(at: number) {
    const elapsed = Math.max(0, at - this.last);
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * (this.capacity / this.windowMs));
    this.last = at;
  }

  take(): boolean {
    const at = this.now();
    if (at < this.pausedUntil) return false;
    this.refill(at);
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }

  pause(seconds: number): void {
    const until = this.now() + Math.max(1, seconds) * 1000;
    this.pausedUntil = Math.max(this.pausedUntil, until);
  }

  retryAfterSeconds(): number {
    const remaining = this.pausedUntil - this.now();
    return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
  }
}
