import { describe, expect, it, vi } from 'vitest';
import { TokenBucket } from '../../src/auto/limiter.ts';
import { runAutoCapture, type AutoDeps } from '../../src/auto/orchestrator.ts';
import { DEFAULT_AUTO_CONFIG, type AutoConfig, type AutoEvent } from '../../src/auto/types.ts';
import type { CaptureRecord, Settings } from '../../src/lib/types.ts';

const settings: Settings = {
  apiBase: 'http://127.0.0.1:8788',
  webBase: 'http://localhost:5174',
  token: 'pat',
  locale: 'auto',
};

function deps(overrides: Partial<AutoDeps> = {}): AutoDeps & { events: AutoEvent[]; records: CaptureRecord[] } {
  const events: AutoEvent[] = [];
  const records: CaptureRecord[] = [];
  const config: AutoConfig = {
    ...DEFAULT_AUTO_CONFIG,
    enabled: true,
    allow: ['docs.example.com'],
    defaultContextByHost: { 'docs.example.com': 'ctx_1' },
  };
  return {
    loadSettings: async () => settings,
    loadConfig: async () => config,
    extract: async () => ({ ok: true, title: 'Page', text: 'body', url: 'https://docs.example.com/a', selected: false }),
    ingest: async () => ({ status: 'captured', result: { imported: 1, skipped: 0, item_ids: ['raw_1'] } }),
    addMember: async () => ({ ok: true }),
    deviceId: async () => 'device-1',
    buildBody: async () => ({ docs: [] }),
    dedupeKey: async () => 'key-1',
    record: async (record) => { records.push(record); },
    event: async (event) => { events.push(event); },
    hasPermission: async () => true,
    isActive: async () => true,
    limiter: new TokenBucket(10, 60_000, () => 0),
    ...overrides,
    events,
    records,
  };
}

describe('auto orchestrator', () => {
  it('captures an allowed active page and attaches the default context', async () => {
    const base = deps();
    const addMember = vi.fn(async () => ({ ok: true }));
    base.addMember = addMember;

    const event = await runAutoCapture({ tabId: 1, url: 'https://docs.example.com/a', title: 'Page' }, base);

    expect(event.result).toBe('captured');
    expect(addMember).toHaveBeenCalledWith(settings, 'ctx_1', 'raw_1', expect.any(String));
    expect(base.records[0]?.result).toBe('saved');
    expect(base.events).toHaveLength(1);
  });

  it('skips a sensitive path before touching the page', async () => {
    const extract = vi.fn();
    const base = deps({ extract });
    base.loadConfig = async () => ({
      ...DEFAULT_AUTO_CONFIG,
      enabled: true,
      allow: ['docs.example.com'],
    });

    const event = await runAutoCapture({ tabId: 1, url: 'https://docs.example.com/login', title: 'Login' }, base);

    expect(event.result).toBe('skipped_sensitive');
    expect(extract).not.toHaveBeenCalled();
  });

  it('skips excluded hosts', async () => {
    const base = deps();
    base.loadConfig = async () => ({
      ...DEFAULT_AUTO_CONFIG,
      enabled: true,
      allow: ['docs.example.com'],
      exclude: ['docs.example.com'],
    });

    const event = await runAutoCapture({ tabId: 1, url: 'https://docs.example.com/a', title: 'Page' }, base);
    expect(event.result).toBe('skipped');
    expect(event.reason).toBe('excluded');
  });

  it('skips when the tab is no longer active', async () => {
    const base = deps({ isActive: async () => false });
    const event = await runAutoCapture({ tabId: 1, url: 'https://docs.example.com/a', title: 'Page' }, base);
    expect(event.result).toBe('skipped');
    expect(event.reason).toBe('inactive');
  });

  it('records rate-limit backoff', async () => {
    const pause = vi.fn();
    const base = deps({
      ingest: async () => ({ status: 'rate_limited', retryAfter: 42 }),
      limiter: { take: () => true, pause, retryAfterSeconds: () => 0 } as unknown as TokenBucket,
    });

    const event = await runAutoCapture({ tabId: 1, url: 'https://docs.example.com/a', title: 'Page' }, base);
    expect(event.result).toBe('rate_limited');
    expect(pause).toHaveBeenCalledWith(42);
  });
});
