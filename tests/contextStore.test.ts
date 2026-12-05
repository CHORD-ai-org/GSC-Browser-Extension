import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadContextState, noteContextViewed } from '../src/lib/contextStore.ts';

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

describe('context store', () => {
  it('keeps five recent ids, newest first, without duplicates', async () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) await noteContextViewed(id);
    const state = await loadContextState();
    expect(state.recentIds).toEqual(['f', 'e', 'd', 'c', 'b']);
    expect(state.selectedId).toBe('f');

    await noteContextViewed('d');
    const updated = await loadContextState();
    expect(updated.recentIds).toEqual(['d', 'f', 'e', 'c', 'b']);
    expect(updated.selectedId).toBe('d');
  });
});
