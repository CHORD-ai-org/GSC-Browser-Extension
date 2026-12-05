import { DEFAULT_SETTINGS, type Settings } from './types.ts';

const KEY = 'gsc.settings';

export async function loadSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get(KEY);
  const saved = result[KEY] as Partial<Settings> | undefined;
  return { ...DEFAULT_SETTINGS, ...(saved ?? {}) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [KEY]: settings });
}
