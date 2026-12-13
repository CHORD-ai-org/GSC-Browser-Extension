const KEY = 'gsc.contextState';

export type ContextState = {
  recentIds: string[];
  selectedId?: string;
  /** 「记住上次 Context」开关；老数据没有这个字段时按 true 处理。 */
  remember?: boolean;
};

const EMPTY: ContextState = { recentIds: [], remember: true };

export async function loadContextState(): Promise<ContextState> {
  const stored = await chrome.storage.local.get(KEY);
  const value = stored[KEY] as Partial<ContextState> | undefined;
  return { ...EMPTY, ...(value ?? {}) };
}

export async function saveContextState(state: ContextState): Promise<void> {
  await chrome.storage.local.set({ [KEY]: state });
}

export async function noteContextViewed(id: string): Promise<ContextState> {
  const current = await loadContextState();
  const next: ContextState = {
    ...current,
    recentIds: [id, ...current.recentIds.filter((item) => item !== id)].slice(0, 5),
    selectedId: id,
  };
  await saveContextState(next);
  return next;
}

export async function setRememberLastContext(remember: boolean): Promise<ContextState> {
  const current = await loadContextState();
  const next: ContextState = { ...current, remember };
  await saveContextState(next);
  return next;
}
