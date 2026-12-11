/**
 * 离线队列的单测（S1）。
 *
 * 重点不在「能存能取」，而在两件会让用户丢数据/重复入库的事：
 *  1. flush **复用入队时的幂等键**——重新生成会被后端当新条目；
 *  2. 失败条目**留在队列里**，成功（含被后端去重跳过的）才出队。
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { clearQueue, enqueue, flushQueue, readQueue, type QueuedCapture } from '../src/lib/queue.ts';

const store = new Map<string, unknown>();

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, 'chrome', {
    configurable: true,
    writable: true,
    value: {
      storage: {
        local: {
          get: async (key: string) => ({ [key]: store.get(key) }),
          set: async (values: Record<string, unknown>) => {
            for (const [key, value] of Object.entries(values)) store.set(key, value);
          },
        },
      },
    },
  });
});

function entry(overrides: Partial<Parameters<typeof enqueue>[0]> = {}) {
  return {
    kind: 'batch' as const,
    body: { docs: [{ title: 't', content_text: 'body' }] },
    title: '标题',
    url: 'https://example.com/a',
    domain: 'example.com',
    mode: 'page' as const,
    ...overrides,
  };
}

describe('offline queue', () => {
  it('stores entries with a generated idempotency key', async () => {
    const count = await enqueue(entry());
    expect(count).toBe(1);

    const list = await readQueue();
    expect(list).toHaveLength(1);
    expect(list[0]?.key).toMatch(/[0-9a-f-]{36}/);
    expect(list[0]?.queuedAt).toBeTruthy();
  });

  it('keeps the caller-provided key (flush must reuse it)', async () => {
    await enqueue(entry({ key: 'fixed-key-1' }));
    const list = await readQueue();
    expect(list[0]?.key).toBe('fixed-key-1');
  });

  it('truncates long text so the 10MB quota cannot be blown', async () => {
    const long = 'x'.repeat(9000);
    await enqueue(entry({ body: { docs: [{ title: 't', content_text: long }] } }));
    const list = await readQueue();
    const text = (list[0]?.body as { docs: Array<{ content_text: string }> }).docs[0]?.content_text ?? '';
    expect(text.length).toBeLessThan(4300);
    expect(text.endsWith('…[离线入队时截断]')).toBe(true);
  });

  it('drops the oldest when over the cap', async () => {
    for (let i = 0; i < 55; i += 1) {
      await enqueue(entry({ title: `t${i}`, url: `https://example.com/${i}` }));
    }
    const list = await readQueue();
    expect(list).toHaveLength(50);
    expect(list[0]?.title).toBe('t5');
    expect(list.at(-1)?.title).toBe('t54');
  });

  it('removes sent and dedupe-skipped entries, keeps failed ones', async () => {
    await enqueue(entry({ key: 'ok-1', title: 'a' }));
    await enqueue(entry({ key: 'skip-1', title: 'b' }));
    await enqueue(entry({ key: 'fail-1', title: 'c' }));

    const outcome = await flushQueue(async (item: QueuedCapture) => {
      if (item.key === 'fail-1') return { ok: false, error: 'network' };
      if (item.key === 'skip-1') return { ok: true, skipped: true };
      return { ok: true };
    });

    expect(outcome.sent).toBe(1);
    expect(outcome.skipped).toBe(1);
    expect(outcome.failed).toBe(1);
    expect(outcome.remaining).toBe(1);
    expect(outcome.lastError).toBe('network');

    const list = await readQueue();
    expect(list.map((e) => e.key)).toEqual(['fail-1']);
  });

  it('treats a thrown send as failed and keeps the entry', async () => {
    await enqueue(entry({ key: 'boom' }));
    const outcome = await flushQueue(async () => {
      throw new Error('offline');
    });
    expect(outcome.failed).toBe(1);
    expect(outcome.remaining).toBe(1);
    expect((await readQueue())[0]?.key).toBe('boom');
  });

  it('is a no-op on an empty queue', async () => {
    const outcome = await flushQueue(async () => ({ ok: true }));
    expect(outcome).toMatchObject({ sent: 0, skipped: 0, failed: 0, remaining: 0 });
  });

  it('clearQueue empties it', async () => {
    await enqueue(entry());
    await clearQueue();
    expect(await readQueue()).toEqual([]);
  });
});
