/**
 * 离线预览入口：用 stub 替换 chrome.* 与 fetch，让真实 Side Panel 组件
 * 在不装扩展的情况下也能渲染出来（截图对比 / 视觉验收用）。
 * 只用于开发与素材，不进 dist、不进 zip。
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../src/sidepanel/App.tsx';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const CONTEXTS = [
  { id: 'ctx-1', title: 'Agent 记忆与裁决边界', subject: 'Context Engineering', member_ids: ['item-1'] },
  { id: 'ctx-2', title: '长上下文窗口的工程约束', subject: 'LLM Infra', member_ids: [] },
  { id: 'ctx-3', title: '浏览器采集与知识回流', subject: 'Extension', member_ids: [] },
];

const STATE: Record<string, unknown> = {
  'gsc.settings': { apiBase: 'http://127.0.0.1:8788', webBase: 'http://localhost:5174', token: 'pat_preview' },
  'gsc.captureState': {
    deviceId: 'preview-device',
    records: [
      {
        key: 'a1',
        title: 'Context Engineering: Why Agent Memory Needs Explicit Human Verdicts',
        url: 'https://martinfowler.com/articles/context-engineering-verdicts.html',
        domain: 'martinfowler.com',
        capturedAt: minutesAgo(2),
        result: 'saved',
        itemId: 'item-1',
      },
      {
        key: 'a2',
        title: 'Same page as the previous capture, deduplicated locally',
        url: 'https://martinfowler.com/articles/context-engineering-verdicts.html',
        domain: 'martinfowler.com',
        capturedAt: minutesAgo(9),
        result: 'duplicate',
      },
      {
        key: 'a3',
        title: 'Capture while the API was down — staged instead of silently dropped',
        url: 'https://simonwillison.net/2026/Dec/agent-memory/',
        domain: 'simonwillison.net',
        capturedAt: minutesAgo(41),
        result: 'queued',
      },
      {
        key: 'a4',
        title: 'A paragraph worth keeping, captured from the selection mode',
        url: 'https://www.anthropic.com/research/context',
        domain: 'anthropic.com',
        capturedAt: minutesAgo(180),
        result: 'draft',
      },
    ],
    lastContextIds: ['ctx-1'],
  },
  'gsc.contextState': { recentIds: ['ctx-1', 'ctx-2'], selectedId: 'ctx-1' },
  'gsc.auto': {
    config: {
      enabled: true,
      paused: false,
      allow: ['martinfowler.com'],
      exclude: [],
      defaultContextByHost: { 'martinfowler.com': 'ctx-1' },
    },
    events: [
      {
        url: 'https://martinfowler.com/articles/context-engineering-verdicts.html',
        title: 'Context Engineering: Why Agent Memory Needs Explicit Human Verdicts',
        at: minutesAgo(2),
        result: 'captured',
      },
    ],
  },
};

const memory: Record<string, unknown> = { ...STATE };

const storageGet = async (keys?: string | string[] | Record<string, unknown> | null) => {
  if (keys === undefined || keys === null) return { ...memory };
  if (typeof keys === 'string') return { [keys]: memory[keys] };
  if (Array.isArray(keys)) return Object.fromEntries(keys.map((key) => [key, memory[key]]));
  return Object.fromEntries(
    Object.entries(keys).map(([key, fallback]) => [key, memory[key] ?? fallback]),
  );
};

const storageSet = async (items: Record<string, unknown>) => {
  Object.assign(memory, items);
};

const PAGE_TITLE = 'Context Engineering: Why Agent Memory Needs Explicit Human Verdicts';
const PAGE_URL = 'https://martinfowler.com/articles/context-engineering-verdicts.html';
const ARTICLE = `${PAGE_TITLE} — 探讨多 Agent 系统中「静默改写共享记忆」引发的幻觉级联风险，并提出以显式提案（Proposal）隔离原始证据与定稿事实的工程模式。`.repeat(3);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const stubFetch = async (input: RequestInfo | URL) => {
  const url = String(input);
  if (url.includes('/api/v1/items?')) return json({ ok: true, items: [] });
  if (url.includes('/api/v1/contexts')) return json({ ok: true, contexts: CONTEXTS });
  if (url.includes('/api/v1/items/')) {
    return json({ ok: true, item: { id: 'item-1', title: 'Context Engineering', type: 'raw.document' } });
  }
  return json({ ok: true, imported: 1, skipped: 0, item_ids: ['item-new'] });
};

const chromeStub = {
  storage: {
    local: { get: storageGet, set: storageSet },
    onChanged: { addListener: () => {}, removeListener: () => {} },
  },
  tabs: {
    query: (_query: unknown, callback: (tabs: unknown[]) => void) =>
      callback([{ id: 1, title: PAGE_TITLE, url: PAGE_URL }]),
    create: () => {},
    sendMessage: async () => ({
      ok: true,
      title: PAGE_TITLE,
      text: ARTICLE,
      url: PAGE_URL,
      selected: true,
    }),
  },
  scripting: { executeScript: async () => {} },
  permissions: { contains: async () => true, request: async () => true },
};

(globalThis as unknown as { chrome: unknown }).chrome = chromeStub;
(globalThis as unknown as { fetch: unknown }).fetch = stubFetch;

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

createRoot(root).render(<App />);

/* 预览变体：draft（点 Page 出预览卡）/ settings（进设置页） */
const view =
  (globalThis as unknown as { __GSC_PREVIEW_VIEW__?: string }).__GSC_PREVIEW_VIEW__ ??
  new URLSearchParams(location.search).get('view');

const clickWhenReady = (selector: string, attempt = 0) => {
  const target = document.querySelector<HTMLButtonElement>(selector);
  if (!target) {
    if (attempt < 40) setTimeout(() => clickWhenReady(selector, attempt + 1), 50);
    return;
  }
  target.click();
};

if (view === 'draft') setTimeout(() => clickWhenReady('.segmented .segment'), 80);
if (view === 'settings') setTimeout(() => clickWhenReady('button[aria-label="Settings"]'), 80);
