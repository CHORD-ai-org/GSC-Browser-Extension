import type { Locale } from '../i18n/catalog.ts';

export type ConnectionStatus =
  | 'checking'
  | 'connected'
  | 'unreachable'
  | 'bad_token'
  | 'cors'
  | 'failed';

export type Settings = {
  apiBase: string;
  webBase: string;
  token: string;
  /** 'auto' 跟随浏览器语言；否则锁定到某个支持的 locale。 */
  locale: 'auto' | Locale;
};

export const DEFAULT_SETTINGS: Settings = {
  apiBase: 'http://127.0.0.1:8788',
  webBase: 'http://localhost:5174',
  token: '',
  locale: 'auto',
};

export type PageInfo = {
  title: string;
  url: string;
  hostname: string;
  supported: boolean;
  tabId?: number;
  /** 当前标签页的图标（由 chrome.tabs 提供，不联网）。 */
  favicon?: string;
};

export type ContextSummary = {
  id: string;
  title: string;
  subject: string;
  member_ids: string[];
};

export type CaptureMode = 'page' | 'selection' | 'link';

/**
 * 捕获结果。前六个是原型定义的用户可见状态，后两个是运维态。
 *
 * `draft` / `promoted` 需要后端在 `/api/v1/ingest/batch` 返回条目 status，
 * 当前 `BatchResult` 只有 imported/skipped —— 见 Sprint Plan/01-S1 §7。
 */
export type CaptureResult =
  | 'saved'         // 已入库
  | 'duplicate'     // 已去重跳过
  | 'queued'        // 待同步队列（离线入队）
  | 'unclassified'  // 暂不归类（捕获时没选 Context）
  | 'draft'         // 草稿待整理（待后端支持）
  | 'promoted'      // 已转正入库（待后端支持）
  | 'failed'
  | 'rate_limited';

export type CaptureRecord = {
  key: string;
  title: string;
  url: string;
  domain: string;
  capturedAt: string;
  result: CaptureResult;
  itemId?: string;
  /** 捕获粒度；老记录没有这个字段，展示时回落到 page。 */
  mode?: CaptureMode;
  /** 由 Auto Mode 触发（Recent 行首显示 [自动]）。 */
  auto?: boolean;
  /** 当时选中的 Context 标题，供 Recent 行展开后显示。 */
  contextTitles?: string[];
};

/** 当前页在 Panel 里的捕获状态，由本地记录推导。 */
export type PageCaptureState = 'not_captured' | 'captured' | 'draft' | 'queued' | 'excluded';
