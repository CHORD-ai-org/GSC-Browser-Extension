import { useCallback, useEffect, useState } from 'react';
import { loadAutoState, saveAutoConfig } from '../auto/store.ts';
import { DEFAULT_AUTO_CONFIG, type AutoConfig, type AutoEvent } from '../auto/types.ts';
import { buildBatchBody, dedupeKey, newIdempotencyKey } from '../lib/capture.ts';
import { addCaptureRecord, deviceId, lastContextIds, loadCaptureState, setLastContextIds } from '../lib/captureStore.ts';
import { enqueue, flushQueue, readQueue, type QueuedCapture } from '../lib/queue.ts';
import { loadContextState, noteContextViewed, type ContextState } from '../lib/contextStore.ts';
import {
  addContextMember,
  createLinkItem,
  getItem,
  ingestPage,
  listContexts,
  probe,
  type CaptureOutcome,
  type ItemSummary,
} from '../lib/gsc.ts';
import { extractFromTab } from '../lib/inject.ts';
import { pageInfo } from '../lib/page.ts';
import { hasOriginPermission, originPatternOf, requestOriginPermission, sensitivePath } from '../lib/permissions.ts';
import { loadSettings, saveSettings } from '../lib/storage.ts';
import {
  DEFAULT_SETTINGS,
  type CaptureMode,
  type CaptureRecord,
  type ConnectionStatus,
  type ContextSummary,
  type PageInfo,
  type Settings,
} from '../lib/types.ts';
import AutoModeControl from '../ui/AutoModeControl.tsx';
import CapturePanel from '../ui/CapturePanel.tsx';
import ContextAccess from '../ui/ContextAccess.tsx';
import CapturePreview, { type Draft } from '../ui/CapturePreview.tsx';
import ContextPicker from '../ui/ContextPicker.tsx';
import CurrentPage from '../ui/CurrentPage.tsx';
import Header from '../ui/Header.tsx';
import RecentCaptures from '../ui/RecentCaptures.tsx';
import SettingsView from '../ui/SettingsView.tsx';

/**
 * 把队列里的条目发给后端。幂等键复用入队时那个（`entry.key`）——
 * 重新生成会让后端当成新条目，同一页面被重复入库。
 */
async function sendQueuedCapture(
  settings: Settings,
  entry: QueuedCapture,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  if (entry.kind === 'link') {
    const write = await createLinkItem(settings, entry.body, entry.key);
    return { ok: write.ok, error: write.error };
  }
  const outcome = await ingestPage(settings, entry.body, entry.key);
  if (outcome.status === 'captured') return { ok: true };
  if (outcome.status === 'skipped') return { ok: true, skipped: true };
  return { ok: false, error: outcome.error };
}

function resultOf(status: CaptureOutcome['status']): CaptureRecord['result'] {
  if (status === 'captured') return 'saved';
  if (status === 'skipped') return 'duplicate';
  if (status === 'rate_limited') return 'rate_limited';
  return 'failed';
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<ConnectionStatus>('checking');
  const [page, setPage] = useState<PageInfo | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [mode, setMode] = useState<CaptureMode>('page');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('就绪');

  const [contexts, setContexts] = useState<ContextSummary[]>([]);
  const [selectedContexts, setSelectedContexts] = useState<string[]>([]);
  const [lastIds, setLastIds] = useState<string[]>([]);
  const [records, setRecords] = useState<CaptureRecord[]>([]);
  const [contextState, setContextState] = useState<ContextState>({ recentIds: [] });
  const [related, setRelated] = useState<ItemSummary[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [autoConfig, setAutoConfig] = useState<AutoConfig>(DEFAULT_AUTO_CONFIG);
  const [autoEvents, setAutoEvents] = useState<AutoEvent[]>([]);

  const refresh = useCallback(async (next: Settings) => {
    setStatus('checking');
    const connection = await probe(next);
    setStatus(connection);
    if (connection === 'connected') {
      /* 连上了就把离线队列冲掉。成功（含后端去重跳过）的出队，失败的留着。 */
      const queuedNow = await readQueue();
      if (queuedNow.length > 0) {
        const outcome = await flushQueue((entry: QueuedCapture) => sendQueuedCapture(next, entry));
        if (outcome.sent + outcome.skipped > 0) {
          const recordsNow = await loadCaptureState();
          setRecords(recordsNow.records);
          setMessage(`离线队列已同步 ${outcome.sent + outcome.skipped} 条`);
        } else if (outcome.remaining > 0) {
          setMessage(`离线队列仍有 ${outcome.remaining} 条待同步`);
        }
      }
      const listed = await listContexts(next);
      setContexts(listed.ok ? listed.contexts : []);
    } else {
      setContexts([]);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [stored, state, viewed, auto] = await Promise.all([
        loadSettings(),
        loadCaptureState(),
        loadContextState(),
        loadAutoState(),
      ]);
      if (!alive) return;
      setSettings(stored);
      setRecords(state.records);
      setLastIds(state.lastContextIds);
      setSelectedContexts(state.lastContextIds);
      setContextState(viewed);
      setAutoConfig(auto.config);
      setAutoEvents(auto.events);
      await refresh(stored);
    })();

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (alive && tab) setPage(pageInfo(tab.title ?? '', tab.url ?? '', tab.id));
    });

    return () => { alive = false; };
  }, [refresh]);

  useEffect(() => {
    const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area !== 'local' || !changes['gsc.auto']) return;
      const next = changes['gsc.auto'].newValue as { config?: AutoConfig; events?: AutoEvent[] } | undefined;
      if (!next) return;
      setAutoConfig({ ...DEFAULT_AUTO_CONFIG, ...(next.config ?? {}) });
      setAutoEvents(Array.isArray(next.events) ? next.events : []);
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  const onSave = async (next: Settings) => {
    await saveSettings(next);
    setSettings(next);
    setShowSettings(false);
    await refresh(next);
  };

  const prepare = async (nextMode: CaptureMode) => {
    setMode(nextMode);
    setDraft(null);
    if (!page || !page.supported) {
      setMessage('当前页面不支持捕获');
      return;
    }
    if (sensitivePath(page.url)) {
      setMessage('跳过（敏感页）');
      return;
    }
    if (nextMode === 'link') {
      setDraft({ mode: 'link', title: page.title, url: page.url, text: page.url, selected: false });
      setMessage('已准备好保存链接');
      return;
    }
    if (page.tabId === undefined) {
      setMessage('无法定位当前标签页');
      return;
    }

    setPreparing(true);
    setMessage('正在读取页面…');
    try {
      const origin = originPatternOf(page.url);
      if (!origin) throw new Error('不支持的页面地址');
      const granted = await hasOriginPermission(origin);
      if (!granted && !(await requestOriginPermission(origin))) {
        setMessage('权限未授予');
        return;
      }
      const payload = await extractFromTab(page.tabId, nextMode === 'page' ? 'page' : 'selection');
      if (!payload.ok) {
        setMessage(payload.reason === 'sensitive' ? '跳过（敏感页）' : payload.reason === 'empty' ? '未找到可捕获内容' : '提取失败');
        return;
      }
      setDraft({
        mode: nextMode,
        title: payload.title,
        url: payload.url,
        text: payload.text,
        selected: payload.selected,
      });
      setMessage('已准备好，确认后捕获');
    } catch (error) {
      setMessage(`读取失败：${String(error)}`);
    } finally {
      setPreparing(false);
    }
  };

  const confirmCapture = async () => {
    if (!draft || busy) return;
    setBusy(true);
    setMessage('捕获中…');

    /* 离线：不假装成功，直接入队。判据用连接探针的 status（不是 navigator.onLine）——
       后端挂了但网络通时 onLine 为 true，那时排队才是对的。 */
    if (status !== 'connected') {
      const isLink = draft.mode === 'link';
      const offlineBody = isLink
        ? {
            type: 'raw.document',
            title: draft.title,
            domain: 'knowledge',
            origin: 'user',
            source_label: 'browser:link',
            fields: { content_text: draft.url, locator: draft.url },
          }
        : await buildBatchBody(settings, {
            title: draft.title,
            text: draft.text,
            url: draft.url,
            sessionId: await deviceId(),
          });
      const pending = await enqueue({
        kind: isLink ? 'link' : 'batch',
        body: offlineBody,
        title: draft.title,
        url: draft.url,
        domain: new URL(draft.url).hostname,
        mode: draft.mode,
      });
      const queuedRecord: CaptureRecord = {
        key: await dedupeKey(draft.url, draft.text),
        title: draft.title,
        url: draft.url,
        domain: new URL(draft.url).hostname,
        capturedAt: new Date().toISOString(),
        result: 'queued',
      };
      await addCaptureRecord(queuedRecord);
      setRecords((previous) => [queuedRecord, ...previous.filter((r) => r.key !== queuedRecord.key)].slice(0, 20));
      setMessage(`已存入离线待同步队列（${pending} 条待同步）`);
      setBusy(false);
      return;
    }

    let outcome: CaptureOutcome;
    let itemId: string | undefined;

    try {
      if (draft.mode === 'link') {
        const write = await createLinkItem(settings, {
          type: 'raw.document',
          title: draft.title,
          domain: 'knowledge',
          origin: 'user',
          source_label: 'browser:link',
          fields: { content_text: draft.url, locator: draft.url },
        }, newIdempotencyKey());
        itemId = write.itemId;
        outcome = {
          status: write.retryAfter ? 'rate_limited' : write.ok ? 'captured' : 'failed',
          retryAfter: write.retryAfter,
          error: write.error,
        };
      } else {
        const sessionId = await deviceId();
        const body = await buildBatchBody(settings, {
          title: draft.title,
          text: draft.text,
          url: draft.url,
          sessionId,
        });
        outcome = await ingestPage(settings, body, newIdempotencyKey());
        itemId = outcome.result?.item_ids?.[0];
      }
    } catch (error) {
      outcome = { status: 'failed', error: String(error) };
    }

    let contextFailures = 0;
    if ((outcome.status === 'captured' || outcome.status === 'skipped') && itemId && selectedContexts.length > 0) {
      for (const contextId of selectedContexts) {
        const write = await addContextMember(settings, contextId, itemId, newIdempotencyKey());
        if (!write.ok) contextFailures += 1;
      }
      if (contextFailures === 0) await setLastContextIds(selectedContexts);
    }

    const record: CaptureRecord = {
      key: await dedupeKey(draft.url, draft.text),
      title: draft.title,
      url: draft.url,
      domain: new URL(draft.url).hostname,
      capturedAt: new Date().toISOString(),
      result: resultOf(outcome.status),
      itemId,
    };
    await addCaptureRecord(record);
    setRecords((previous) => [record, ...previous.filter((r) => r.key !== record.key)].slice(0, 20));

    if (outcome.status === 'captured') {
      setMessage(contextFailures ? `已捕获，但 ${contextFailures} 个 Context 关联失败` : '已捕获');
      setDraft(null);
    } else if (outcome.status === 'skipped') {
      setMessage('跳过（内容未变）');
      setDraft(null);
    } else if (outcome.status === 'rate_limited') {
      setMessage(`限流中，请 ${outcome.retryAfter ?? 60} 秒后再试`);
    } else {
      setMessage(outcome.error ? `捕获失败：${outcome.error}` : '捕获失败');
    }

    setBusy(false);
  };

  const toggleContext = (id: string) => {
    setSelectedContexts((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  };

  const clearDefault = async () => {
    await setLastContextIds([]);
    setLastIds([]);
    setSelectedContexts([]);
    setMessage('已清除默认 Context');
  };

  const toggleAuto = async () => {
    const next = { ...autoConfig, enabled: !autoConfig.enabled };
    await saveAutoConfig(next);
    setAutoConfig(next);
  };

  const saveAuto = async (next: AutoConfig) => {
    await saveAutoConfig(next);
    setAutoConfig(next);
  };

  const selectContext = async (id: string) => {
    const nextState = await noteContextViewed(id);
    setContextState(nextState);
    setRelated([]);

    const context = contexts.find((c) => c.id === id);
    const memberIds = (context?.member_ids ?? []).slice(0, 5);
    if (memberIds.length === 0) {
      setRelatedLoading(false);
      return;
    }

    setRelatedLoading(true);
    const results = await Promise.allSettled(memberIds.map((itemId) => getItem(settings, itemId)));
    const loaded: ItemSummary[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value.ok && result.value.item) loaded.push(result.value.item);
    }
    setRelated(loaded);
    setRelatedLoading(false);
  };

  const openRecord = (record: CaptureRecord) => {
    const path = record.itemId ? `/raw/${record.itemId}` : '/raw';
    void chrome.tabs.create({ url: `${settings.webBase.replace(/\/+$/, '')}${path}` });
  };

  if (showSettings) {
    return (
      <SettingsView
        settings={settings}
        onSave={onSave}
        onBack={() => setShowSettings(false)}
        autoConfig={autoConfig}
        contexts={contexts}
        onSaveAuto={saveAuto}
      />
    );
  }

  const contextTitles = contexts.filter((c) => selectedContexts.includes(c.id)).map((c) => c.title);
  const canCapture = Boolean(draft) && !busy && !preparing && status === 'connected';
  const recentRank = (id: string) => {
    const index = contextState.recentIds.indexOf(id);
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  const visibleContexts = [...contexts].sort((a, b) => recentRank(a.id) - recentRank(b.id)).slice(0, 5);

  return (
    <div className="app">
      <Header status={status} onSettings={() => setShowSettings(true)} />
      <CurrentPage page={page} />
      <AutoModeControl
        config={autoConfig}
        lastEvent={autoEvents[0]}
        onToggle={() => void toggleAuto()}
        onOpenSettings={() => setShowSettings(true)}
      />
      <CapturePanel mode={mode} onMode={(next) => void prepare(next)} />
      {draft && <CapturePreview draft={draft} contextTitles={contextTitles} />}
      <ContextPicker
        contexts={contexts}
        selectedIds={selectedContexts}
        lastIds={lastIds}
        onToggle={toggleContext}
        onClearDefault={() => void clearDefault()}
      />
      <div className="action-row">
        <p className={`status-line ${busy ? 'status-line--busy' : ''}`} role="status" aria-live="polite">{message}</p>
        <button className="primary" type="button" disabled={!canCapture} onClick={() => void confirmCapture()}>
          {busy ? '捕获中…' : '捕获到 GSC'}
        </button>
      </div>
      <RecentCaptures records={records} onOpen={openRecord} />
      <ContextAccess
        contexts={visibleContexts}
        selectedId={contextState.selectedId}
        related={related}
        relatedLoading={relatedLoading}
        webBase={settings.webBase}
        onSelect={(id) => void selectContext(id)}
      />
    </div>
  );
}
