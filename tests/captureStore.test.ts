import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addCaptureRecord, deviceId, lastContextIds, setLastContextIds } from '../src/lib/captureStore.ts';
import type { CaptureRecord } from '../src/lib/types.ts';

const store = new Map<string, unknown>();

beforeEach(() => {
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

afterEach(() => {
  store.clear();
  delete (globalThis as { chrome?: unknown }).chrome;
});

const record = (key: string): CaptureRecord => ({
  key,
  title: key,
  url: `https://example.com/${key}`,
  domain: 'example.com',
  capturedAt: new Date().toISOString(),
  result: 'captured',
});

describe('capture store', () => {
  it('generates and reuses a device id', async () => {
    const first = await deviceId();
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(await deviceId()).toBe(first);
  });

  it('keeps at most 20 recent records and replaces same key', async () => {
    for (let i = 0; i < 21; i++) await addCaptureRecord(record(`k${i}`));
    const state = await chrome.storage.local.get('gsc.captureState');
    const records = (state['gsc.captureState'] as { records: CaptureRecord[] }).records;
    expect(records).toHaveLength(20);
    await addCaptureRecord(record('k20'));
    const updated = (await chrome.storage.local.get('gsc.captureState'))['gsc.captureState'] as { records: CaptureRecord[] };
    expect(updated.records).toHaveLength(20);
    expect(updated.records[0].key).toBe('k20');
  });

  it('round-trips last context ids', async () => {
    await setLastContextIds(['ctx_1', 'ctx_2']);
    expect(await lastContextIds()).toEqual(['ctx_1', 'ctx_2']);
  });
});
