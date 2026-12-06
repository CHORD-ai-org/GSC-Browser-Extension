import type { AutoJob } from './types.ts';

export type ScheduleResult = 'queued' | 'deduped';

type Options = {
  delayMs?: number;
  now?: () => number;
  maxSeen?: number;
};

/**
 * One pending job, one running job, 2s debounce. A newer navigation replaces
 * the pending one instead of growing a queue.
 */
export function createScheduler(run: (job: AutoJob) => Promise<void>, options: Options = {}) {
  const delayMs = options.delayMs ?? 2000;
  const now = options.now ?? Date.now;
  const maxSeen = options.maxSeen ?? 100;

  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: AutoJob | null = null;
  let running = false;
  const seen = new Set<string>();

  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  const flush = async () => {
    clear();
    if (running || !pending) return;
    running = true;
    const job = pending;
    pending = null;
    try {
      await run(job);
    } finally {
      running = false;
    }
    if (pending && !timer) timer = setTimeout(() => void flush(), delayMs);
  };

  const schedule = (job: AutoJob): ScheduleResult => {
    const second = Math.floor(now() / 1000);
    const key = `${job.tabId}:${job.url}:${second}`;
    if (seen.has(key)) return 'deduped';
    seen.add(key);
    if (seen.size > maxSeen) {
      const oldest = seen.values().next().value;
      if (oldest) seen.delete(oldest);
    }

    pending = job;
    clear();
    timer = setTimeout(() => void flush(), delayMs);
    return 'queued';
  };

  return { schedule, flush };
}
