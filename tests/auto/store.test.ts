import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addAutoEvent, loadAutoConfig, loadAutoState, saveAutoConfig } from '../../src/auto/store.ts';
import type { AutoEvent } from '../../src/auto/types.ts';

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

const event = (title: string): AutoEvent => ({
  url: `https://example.com/${title}`,
  title,
  at: new Date().toISOString(),
  result: 'captured',
});

describe('auto store', () => {
  it('defaults to disabled with empty rules', async () => {
    const config = await loadAutoConfig();
    expect(config.enabled).toBe(false);
    expect(config.allow).toEqual([]);
    expect(config.paused).toBe(false);
  });

  it('round-trips config and keeps twenty events', async () => {
    await saveAutoConfig({ enabled: true, paused: false, allow: ['a.example'], exclude: [], defaultContextByHost: {} });
    for (let i = 0; i < 22; i++) await addAutoEvent(event(`e${i}`));
    const state = await loadAutoState();
    expect(state.config.enabled).toBe(true);
    expect(state.config.allow).toEqual(['a.example']);
    expect(state.events).toHaveLength(20);
    expect(state.events[0].title).toBe('e21');
  });
});
