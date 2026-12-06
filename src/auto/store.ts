import { DEFAULT_AUTO_CONFIG, type AutoConfig, type AutoEvent, type AutoState } from './types.ts';

const KEY = 'gsc.auto';

const EMPTY: AutoState = { config: DEFAULT_AUTO_CONFIG, events: [] };

export async function loadAutoState(): Promise<AutoState> {
  const stored = await chrome.storage.local.get(KEY);
  const value = stored[KEY] as Partial<AutoState> | undefined;
  return {
    config: { ...DEFAULT_AUTO_CONFIG, ...(value?.config ?? {}) },
    events: Array.isArray(value?.events) ? value.events : [],
  };
}

export async function saveAutoState(state: AutoState): Promise<void> {
  await chrome.storage.local.set({ [KEY]: state });
}

export async function loadAutoConfig(): Promise<AutoConfig> {
  return (await loadAutoState()).config;
}

export async function saveAutoConfig(config: AutoConfig): Promise<void> {
  const state = await loadAutoState();
  await saveAutoState({ ...state, config });
}

export async function addAutoEvent(event: AutoEvent): Promise<void> {
  const state = await loadAutoState();
  await saveAutoState({ ...state, events: [event, ...state.events].slice(0, 20) });
}
