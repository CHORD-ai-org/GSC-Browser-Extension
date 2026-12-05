import type { CaptureRecord } from './types.ts';

const KEY = 'gsc.captureState';

type CaptureState = {
  deviceId: string;
  records: CaptureRecord[];
  lastContextIds: string[];
};

const EMPTY: CaptureState = { deviceId: '', records: [], lastContextIds: [] };

export async function loadCaptureState(): Promise<CaptureState> {
  const stored = await chrome.storage.local.get(KEY);
  const value = stored[KEY] as Partial<CaptureState> | undefined;
  return { ...EMPTY, ...(value ?? {}) };
}

export async function saveCaptureState(state: CaptureState): Promise<void> {
  await chrome.storage.local.set({ [KEY]: state });
}

export async function deviceId(): Promise<string> {
  const state = await loadCaptureState();
  if (state.deviceId) return state.deviceId;
  const id = crypto.randomUUID();
  await saveCaptureState({ ...state, deviceId: id });
  return id;
}

export async function addCaptureRecord(record: CaptureRecord): Promise<void> {
  const state = await loadCaptureState();
  const records = [record, ...state.records.filter((r) => r.key !== record.key)].slice(0, 20);
  await saveCaptureState({ ...state, records });
}

export async function lastContextIds(): Promise<string[]> {
  return (await loadCaptureState()).lastContextIds;
}

export async function setLastContextIds(ids: string[]): Promise<void> {
  const state = await loadCaptureState();
  await saveCaptureState({ ...state, lastContextIds: ids });
}
