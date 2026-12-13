import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadAutoState, saveAutoConfig } from '../auto/store.ts';
import { DEFAULT_AUTO_CONFIG, type AutoConfig, type AutoEvent } from '../auto/types.ts';
import { I18nProvider, useI18n } from '../i18n/context.tsx';
import { resolveLocale, type Vars } from '../i18n/index.ts';
import { buildBatchBody, dedupeKey, newIdempotencyKey } from '../lib/capture.ts';
import { addCaptureRecord, deviceId, loadCaptureState, setLastContextIds } from '../lib/captureStore.ts';
import { enqueue, flushQueue, readQueue, type QueuedCapture } from '../lib/queue.ts';
import {
  loadContextState,
  noteContextViewed,
  setRememberLastContext,
  type ContextState,
} from '../lib/contextStore.ts';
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
import {
  hasOriginPermission,
  originPatternOf,
  requestOriginPermission,
  sensitivePath,
} from '../lib/permissions.ts';
import { loadSettings, saveSettings } from '../lib/storage.ts';
import {
  DEFAULT_SETTINGS,
  type CaptureMode,
  type CaptureRecord,
  type ConnectionStatus,
  type ContextSummary,
  type PageCaptureState,
  type PageInfo,
  type Settings,
} from '../lib/types.ts';
import AutoModeControl from '../ui/AutoModeControl.tsx';
import CapturePanel from '../ui/CapturePanel.tsx';
import type { Draft } from '../ui/CapturePreview.tsx';
import ContextAccess from '../ui/ContextAccess.tsx';
import ContextPicker from '../ui/ContextPicker.tsx';
import CurrentPage from '../ui/CurrentPage.tsx';
import Header from '../ui/Header.tsx';
import RecentCaptures from '../ui/RecentCaptures.tsx';
import SettingsView from '../ui/SettingsView.tsx';
import ShortcutsPanel from '../ui/ShortcutsPanel.tsx';

type Notice = { key: string; vars?: Vars };

function uiLanguage(): string | undefined {
  try {
    return chrome.i18n?.getUILanguage?.() ?? navigator.language;
  } catch {
    return navigator.language;
  }
}

/** 同一页（忽略 hash / 尾斜杠）才合并成同一条状态。 */
function sameUrl(a: string, b: string): boolean {
  try {
    const left = new URL(a);
    const right = new URL(b);
    return `${left.origin}${left.pathname}${left.search}` === `${right.origin}${right.pathname}${right.search}`;
  } catch {
    return a === b;
  }
}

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
  const locale = resolveLocale(settings.locale, uiLanguage());

  return (
    <I18nProvider locale={locale}>
      <Panel settings={settings} onSettings={setSettings} />
    </I18nProvider>
  );
}

function Panel({
  settings,
  onSettings,
}: {
  settings: Settings;
  onSettings: (next: Settings) => void;
}) {
  const { t } = useI18n();
  const [status, setStatus] = useState<ConnectionStatus>('checking');
  const [page, setPage] = useState<PageInfo | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [mode, setMode] = useState<CaptureMode>('page');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>({ key: 'status.ready' });

  const [contexts, setContexts] = useState<ContextSummary[]>([]);
  const [selectedContexts, setSelectedContexts] = useState<string[]>([]);
  const [lastIds, setLastIds] = useState<string[]>([]);
  const [contextOpen, setContextOpen] = useState(false);
  const [records, setRecords] = useState<CaptureRecord[]>([]);
  const [contextState, setContextState] = useState<ContextState>({ recentIds: [], remember: true });
  const [related, setRelated] = useState<ItemSummary[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [autoConfig, setAutoConfig] = useState<AutoConfig>(DEFAULT_AUTO_CONFIG);
  const [autoEvents, setAutoEvents] = useState<AutoEvent[]>([]);

  const searchRef = useRef<HTMLInputElement | null>(null);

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
          setNotice({ key: 'status.queueSynced', vars: { n: outcome.sent + outcome.skipped } });
        } else if (outcome.remaining > 0) {
          setNotice({ key: 'status.queueRemaining', vars: { n: outcome.remaining } });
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
      onSettings(stored);
      setRecords(state.records);
      setLastIds(state.lastContextIds);
      setSelectedContexts(viewed.remember === false ? [] : state.lastContextIds);
      setContextState(viewed);
      setAutoConfig(auto.config);
      setAutoEvents(auto.events);
      await refresh(stored);
    })();

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (alive && tab) setPage(pageInfo(tab.title ?? '', tab.url ?? '', tab.id, tab.favIconUrl));
    });

    return () => { alive = false; };
  }, [refresh, onSettings]);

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

  const onSaveSettings = async (next: Settings) => {
    await saveSettings(next);
    onSettings(next);
    setShowSettings(false);
    await refresh(next);
  };

  const prepare = async (nextMode: CaptureMode) => {
    setMode(nextMode);
    setDraft(null);
    if (!page || !page.supported) {
      setNotice({ key: 'status.unsupportedPage' });
      return;
    }
    if (sensitivePath(page.url)) {
      setNotice({ key: 'status.sensitive' });
      return;
    }
    if (nextMode === 'link') {
      setDraft({ mode: 'link', title: page.title, url: page.url, text: page.url, selected: false });
      setNotice({ key: 'status.readyLink' });
      return;
    }
    if (page.tabId === undefined) {
      setNotice({ key: 'status.noTab' });
      return;
    }

    setPreparing(true);
    setNotice({ key: 'status.reading' });
    try {
      const origin = originPatternOf(page.url);
      if (!origin) throw new Error('unsupported url');
      const granted = await hasOriginPermission(origin);
      if (!granted && !(await requestOriginPermission(origin))) {
        setNotice({ key: 'status.permissionDenied' });
        return;
      }
      const payload = await extractFromTab(page.tabId, nextMode === 'page' ? 'page' : 'selection');
      if (!payload.ok) {
        setNotice({
          key: payload.reason === 'sensitive'
            ? 'status.sensitive'
            : payload.reason === 'empty'
              ? 'status.noContent'
              : 'status.extractFailed',
        });
        return;
      }
      setDraft({
        mode: nextMode,
        title: payload.title,
        url: payload.url,
        text: payload.text,
        selected: payload.selected,
      });
      setNotice({ key: 'status.prepared' });
    } catch (error) {
      setNotice({ key: 'status.readFailed', vars: { error: String(error) } });
    } finally {
      setPreparing(false);
    }
  };

  const confirmCapture = async () => {
    if (!draft || busy) return;
    setBusy(true);
    setNotice({ key: 'status.capturing' });

    const contextTitles = contexts
      .filter((context) => selectedContexts.includes(context.id))
      .map((context) => context.title);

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
        mode: draft.mode,
        contextTitles,
      };
      await addCaptureRecord(queuedRecord);
      setRecords((previous) => [queuedRecord, ...previous.filter((r) => r.key !== queuedRecord.key)].slice(0, 20));
      setNotice({ key: 'status.offlineQueued', vars: { n: pending } });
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
      if (contextFailures === 0 && contextState.remember !== false) await setLastContextIds(selectedContexts);
    }

    const record: CaptureRecord = {
      key: await dedupeKey(draft.url, draft.text),
      title: draft.title,
      url: draft.url,
      domain: new URL(draft.url).hostname,
      capturedAt: new Date().toISOString(),
      result: resultOf(outcome.status),
      itemId,
      mode: draft.mode,
      contextTitles,
    };
    await addCaptureRecord(record);
    setRecords((previous) => [record, ...previous.filter((r) => r.key !== record.key)].slice(0, 20));

    if (outcome.status === 'captured') {
      setNotice(
        contextFailures
          ? { key: 'status.capturedContextFailed', vars: { n: contextFailures } }
          : { key: 'status.captured' },
      );
      setDraft(null);
    } else if (outcome.status === 'skipped') {
      setNotice({ key: 'status.skipped' });
      setDraft(null);
    } else if (outcome.status === 'rate_limited') {
      setNotice({ key: 'status.rateLimited', vars: { n: outcome.retryAfter ?? 60 } });
    } else {
      setNotice(
        outcome.error
          ? { key: 'status.failedReason', vars: { error: outcome.error } }
          : { key: 'status.failed' },
      );
    }

    setBusy(false);
  };

  const toggleContext = (id: string) => {
    setSelectedContexts((previous) => previous.includes(id)
      ? previous.filter((item) => item !== id)
      : [...previous, id]);
  };

  const clearDefault = async () => {
    await setLastContextIds([]);
    setLastIds([]);
    setNotice({ key: 'status.clearDefaultDone' });
  };

  const changeRemember = async (remember: boolean) => {
    const next = await setRememberLastContext(remember);
    setContextState(next);
    if (!remember) {
      await setLastContextIds([]);
      setLastIds([]);
    }
  };

  const toggleAuto = async () => {
    const next = { ...autoConfig, enabled: !autoConfig.enabled };
    await saveAutoConfig(next);
    setAutoConfig(next);
  };

  const togglePause = async () => {
    const next = { ...autoConfig, paused: !autoConfig.paused };
    await saveAutoConfig(next);
    setAutoConfig(next);
  };

  const saveAuto = async (next: AutoConfig) => {
    await saveAutoConfig(next);
    setAutoConfig(next);
  };

  const allowHost = async () => {
    const host = page?.hostname;
    if (!host) return;
    const pattern = page ? originPatternOf(page.url) : null;
    if (pattern && !(await hasOriginPermission(pattern))) {
      if (!(await requestOriginPermission(pattern))) {
        setNotice({ key: 'status.permissionDenied' });
        return;
      }
    }
    await saveAuto({
      ...autoConfig,
      enabled: true,
      allow: autoConfig.allow.includes(host) ? autoConfig.allow : [...autoConfig.allow, host],
      exclude: autoConfig.exclude.filter((item) => item !== host),
    });
  };

  const excludeHost = async () => {
    const host = page?.hostname;
    if (!host) return;
    await saveAuto({
      ...autoConfig,
      exclude: autoConfig.exclude.includes(host) ? autoConfig.exclude : [...autoConfig.exclude, host],
      allow: autoConfig.allow.filter((item) => item !== host),
    });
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

  /* 快捷键真的能用，不是装饰；输入框里不抢键。 */
  const handlers = useRef({ prepare, confirmCapture });
  handlers.current = { prepare, confirmCapture };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && (
        target.tagName === 'INPUT'
        || target.tagName === 'TEXTAREA'
        || target.tagName === 'SELECT'
        || target.isContentEditable
      ));
      const mod = event.metaKey || event.ctrlKey;

      if (mod && event.key === 'Enter') {
        event.preventDefault();
        if (draft) void handlers.current.confirmCapture();
        else void handlers.current.prepare(mode);
        return;
      }
      if (mod && (event.key === 'k' || event.key === 'K')) {
        event.preventDefault();
        setContextOpen(true);
        return;
      }
      if (mod && event.key === ',') {
        event.preventDefault();
        setShowSettings(true);
        return;
      }
      if (!typing && !mod && (event.key === '1' || event.key === '2' || event.key === '3')) {
        event.preventDefault();
        const nextMode: CaptureMode = event.key === '1' ? 'page' : event.key === '2' ? 'selection' : 'link';
        void handlers.current.prepare(nextMode);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, mode]);

  const pageState = useMemo<PageCaptureState>(() => {
    if (!page || !page.supported) return 'not_captured';
    if (page.hostname && autoConfig.exclude.includes(page.hostname)) return 'excluded';
    const record = records.find((item) => sameUrl(item.url, page.url));
    if (!record) return 'not_captured';
    if (record.result === 'queued') return 'queued';
    if (record.result === 'draft') return 'draft';
    if (record.result === 'saved' || record.result === 'promoted' || record.result === 'duplicate') return 'captured';
    return 'not_captured';
  }, [page, records, autoConfig.exclude]);

  if (showSettings) {
    return (
      <SettingsView
        settings={settings}
        onSave={onSaveSettings}
        onBack={() => setShowSettings(false)}
        autoConfig={autoConfig}
        contexts={contexts}
        onSaveAuto={saveAuto}
      />
    );
  }

  const contextTitles = contexts
    .filter((context) => selectedContexts.includes(context.id))
    .map((context) => context.title);
  const canCapture = Boolean(draft) && !busy && !preparing;
  const recentRank = (id: string) => {
    const index = contextState.recentIds.indexOf(id);
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  const visibleContexts = [...contexts].sort((a, b) => recentRank(a.id) - recentRank(b.id)).slice(0, 5);

  return (
    <div className="app">
      <Header
        status={status}
        hasToken={Boolean(settings.token.trim())}
        shortcutsOpen={shortcutsOpen}
        onToggleShortcuts={() => setShortcutsOpen((open) => !open)}
        onSettings={() => setShowSettings(true)}
      />

      {shortcutsOpen && <ShortcutsPanel onClose={() => setShortcutsOpen(false)} />}

      <CurrentPage page={page} state={pageState} />

      <CapturePanel
        mode={mode}
        onMode={(next) => void prepare(next)}
        draft={draft}
        contextTitles={contextTitles}
        notice={t(notice.key, notice.vars)}
        busy={busy}
        canCapture={canCapture}
        onCapture={() => void confirmCapture()}
      />

      <ContextPicker
        contexts={contexts}
        selectedIds={selectedContexts}
        lastIds={lastIds}
        remember={contextState.remember !== false}
        open={contextOpen}
        onOpenChange={setContextOpen}
        onToggle={toggleContext}
        onClearDefault={() => void clearDefault()}
        onRememberChange={(next) => void changeRemember(next)}
        searchRef={searchRef}
      />

      <AutoModeControl
        config={autoConfig}
        lastEvent={autoEvents[0]}
        host={page?.hostname ?? ''}
        onToggle={() => void toggleAuto()}
        onTogglePause={() => void togglePause()}
        onAllowHost={() => void allowHost()}
        onExcludeHost={() => void excludeHost()}
        onOpenSettings={() => setShowSettings(true)}
      />

      <RecentCaptures
        records={records}
        onOpen={openRecord}
        onManage={() => void chrome.tabs.create({ url: `${settings.webBase.replace(/\/+$/, '')}/raw` })}
      />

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
