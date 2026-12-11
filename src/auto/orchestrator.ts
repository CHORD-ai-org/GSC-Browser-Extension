import { buildBatchBody, dedupeKey, newIdempotencyKey } from '../lib/capture.ts';
import { addCaptureRecord, deviceId } from '../lib/captureStore.ts';
import { addContextMember, ingestPage, type CaptureOutcome } from '../lib/gsc.ts';
import { extractFromTab, type ExtractPayload } from '../lib/inject.ts';
import { hasOriginPermission, originPatternOf } from '../lib/permissions.ts';
import { loadSettings } from '../lib/storage.ts';
import type { CaptureRecord, Settings } from '../lib/types.ts';
import { TokenBucket } from './limiter.ts';
import { eligibility } from './rules.ts';
import { addAutoEvent, loadAutoConfig } from './store.ts';
import type { AutoConfig, AutoEvent, AutoJob, AutoResult } from './types.ts';

export type AutoDeps = {
  loadSettings: () => Promise<Settings>;
  loadConfig: () => Promise<AutoConfig>;
  extract: (tabId: number) => Promise<ExtractPayload>;
  ingest: (settings: Settings, body: unknown, idemKey: string) => Promise<CaptureOutcome>;
  addMember: (settings: Settings, contextId: string, itemId: string, idemKey: string) => Promise<{ ok: boolean }>;
  deviceId: () => Promise<string>;
  buildBody: (settings: Settings, input: { title: string; text: string; url: string; sessionId: string }) => Promise<unknown>;
  dedupeKey: (url: string, text: string) => Promise<string>;
  record: (record: CaptureRecord) => Promise<void>;
  event: (event: AutoEvent) => Promise<void>;
  hasPermission: (origin: string) => Promise<boolean>;
  isActive: (tabId: number) => Promise<boolean>;
  limiter: TokenBucket;
};

const defaultDeps: AutoDeps = {
  loadSettings,
  loadConfig: loadAutoConfig,
  extract: (tabId) => extractFromTab(tabId, 'page'),
  ingest: ingestPage,
  addMember: addContextMember,
  deviceId,
  buildBody: buildBatchBody,
  dedupeKey,
  record: addCaptureRecord,
  event: addAutoEvent,
  hasPermission: hasOriginPermission,
  isActive: async (tabId) => {
    try {
      const tab = await chrome.tabs.get(tabId);
      return tab.active === true;
    } catch {
      return false;
    }
  },
  limiter: new TokenBucket(),
};

function resultOf(status: CaptureOutcome['status']): AutoResult {
  if (status === 'captured') return 'captured';
  if (status === 'skipped') return 'skipped_unchanged';
  if (status === 'rate_limited') return 'rate_limited';
  return 'failed';
}

export async function runAutoCapture(job: AutoJob, deps: AutoDeps = defaultDeps): Promise<AutoEvent> {
  const base = { url: job.url, title: job.title, at: new Date().toISOString() };
  const finish = async (event: AutoEvent) => {
    await deps.event(event);
    return event;
  };

  try {
    const config = await deps.loadConfig();
    if (!config.enabled || config.paused) {
      return await finish({ ...base, result: 'skipped', reason: 'paused' });
    }
    if (!(await deps.isActive(job.tabId))) {
      return await finish({ ...base, result: 'skipped', reason: 'inactive' });
    }

    const check = eligibility(job.url, config);
    if (!check.ok) {
      return await finish({
        ...base,
        result: check.reason === 'sensitive' ? 'skipped_sensitive' : 'skipped',
        reason: check.reason,
      });
    }

    const origin = originPatternOf(job.url);
    if (!origin || !(await deps.hasPermission(origin))) {
      return await finish({ ...base, result: 'skipped', reason: 'no_permission' });
    }

    if (!deps.limiter.take()) {
      return await finish({
        ...base,
        result: 'rate_limited',
        reason: `retry_after:${deps.limiter.retryAfterSeconds()}`,
      });
    }

    const payload = await deps.extract(job.tabId);
    if (!payload.ok) {
      return await finish({
        ...base,
        result: payload.reason === 'sensitive' ? 'skipped_sensitive' : 'failed',
        reason: payload.reason ?? 'extract_failed',
      });
    }

    const settings = await deps.loadSettings();
    if (!settings.apiBase.trim() || !settings.token.trim()) {
      return await finish({ ...base, result: 'failed', reason: 'missing_settings' });
    }

    const url = payload.url || job.url;
    const title = payload.title || job.title;
    const body = await deps.buildBody(settings, {
      title,
      text: payload.text,
      url,
      sessionId: await deps.deviceId(),
    });
    const outcome = await deps.ingest(settings, body, newIdempotencyKey());
    if (outcome.status === 'rate_limited') {
      deps.limiter.pause(outcome.retryAfter ?? 60);
    }

    const itemId = outcome.result?.item_ids?.[0];
    const contextId = config.defaultContextByHost[check.host];
    if ((outcome.status === 'captured' || outcome.status === 'skipped') && itemId && contextId) {
      await deps.addMember(settings, contextId, itemId, newIdempotencyKey());
    }

    /* AutoResult 的词表（captured/skipped）与 CaptureRecord 的新词表（saved/duplicate）
       是两套，这里做映射；不要为了省事合并它们——AutoMode 的日志靠原词表读。 */
    const recordResult: CaptureRecord['result'] = outcome.status === 'captured'
      ? 'saved'
      : outcome.status === 'skipped'
        ? 'duplicate'
        : outcome.status === 'rate_limited'
          ? 'rate_limited'
          : 'failed';
    const record: CaptureRecord = {
      key: await deps.dedupeKey(url, payload.text),
      title,
      url,
      domain: new URL(url).hostname,
      capturedAt: new Date().toISOString(),
      result: recordResult,
      itemId,
    };
    await deps.record(record);

    return await finish({
      ...base,
      title,
      url,
      result: resultOf(outcome.status),
      reason: outcome.error,
    });
  } catch (error) {
    return await finish({ ...base, result: 'failed', reason: String(error) });
  }
}
