import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSettings, saveSettings } from '../src/lib/storage.ts';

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

describe('settings storage', () => {
  it('returns defaults when nothing is saved', async () => {
    const settings = await loadSettings();
    expect(settings.apiBase).toBe('http://127.0.0.1:8788');
    expect(settings.webBase).toBe('http://localhost:5174');
    expect(settings.token).toBe('');
  });

  it('round-trips saved settings', async () => {
    const next = { apiBase: 'https://gsc.example', webBase: 'https://web.example', token: 'pat-1', locale: 'en-US' as const };
    await saveSettings(next);
    expect(await loadSettings()).toEqual(next);
  });

  it('defaults the interface language to follow the browser', async () => {
    expect((await loadSettings()).locale).toBe('auto');
  });
});
