import { afterEach, describe, expect, it, vi } from 'vitest';
import { createScheduler } from '../../src/auto/scheduler.ts';
import type { AutoJob } from '../../src/auto/types.ts';

const job = (url: string): AutoJob => ({ tabId: 1, url, title: url });

afterEach(() => {
  vi.useRealTimers();
});

describe('auto scheduler', () => {
  it('dedupes the same navigation in one second', async () => {
    vi.useFakeTimers();
    const run = vi.fn(async (_job: AutoJob) => {});
    const scheduler = createScheduler(run, { delayMs: 2000 });

    expect(scheduler.schedule(job('https://a.example'))).toBe('queued');
    expect(scheduler.schedule(job('https://a.example'))).toBe('deduped');

    await vi.advanceTimersByTimeAsync(2000);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('keeps only the latest pending navigation', async () => {
    vi.useFakeTimers();
    const run = vi.fn(async (_job: AutoJob) => {});
    const scheduler = createScheduler(run, { delayMs: 2000 });

    scheduler.schedule(job('https://a.example'));
    scheduler.schedule(job('https://b.example'));
    await vi.advanceTimersByTimeAsync(2000);

    expect(run).toHaveBeenCalledTimes(1);
    expect(run.mock.calls[0][0].url).toBe('https://b.example');
  });

  it('does not start a second run while one is running', async () => {
    vi.useFakeTimers();
    let release: (() => void) | undefined;
    const run = vi.fn(async (_job: AutoJob) => {
      await new Promise<void>((resolve) => { release = resolve; });
    });
    const scheduler = createScheduler(run, { delayMs: 100 });

    scheduler.schedule(job('https://a.example'));
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(1);

    scheduler.schedule(job('https://b.example'));
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(1);

    release?.();
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(2);
  });
});
