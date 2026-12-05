import type { ConnectionStatus, ContextSummary, Settings } from './types.ts';

export type BatchResult = {
  imported: number;
  skipped: number;
  item_ids?: string[];
  source_id?: string;
  block_proposals?: number;
};

export type CaptureOutcome = {
  status: 'captured' | 'skipped' | 'failed' | 'rate_limited';
  result?: BatchResult;
  retryAfter?: number;
  error?: string;
};

export type WriteOutcome = {
  ok: boolean;
  itemId?: string;
  status?: number;
  error?: string;
  retryAfter?: number;
};

export type ItemSummary = {
  id: string;
  title: string;
  type: string;
};

/**
 * Frozen v1 client. Phase 1 probe plus Phase 2 capture writes.
 * Kept injectable so unit tests never hit a real GSC instance.
 */
export async function probe(
  settings: Pick<Settings, 'apiBase' | 'token'>,
  fetchImpl: typeof fetch = fetch,
): Promise<ConnectionStatus> {
  const base = settings.apiBase.trim().replace(/\/+$/, '');
  if (!base || !settings.token.trim()) return 'failed';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetchImpl(`${base}/api/v1/items?limit=1`, {
      headers: { authorization: `Bearer ${settings.token}` },
      signal: controller.signal,
    });
    const text = await response.text();
    if (response.status === 200 && /"ok"\s*:\s*true/.test(text)) return 'connected';
    if (response.status === 401) return 'bad_token';
    if (response.status === 403 && /origin not allowed/i.test(text)) return 'cors';
    return 'failed';
  } catch {
    return 'unreachable';
  } finally {
    clearTimeout(timer);
  }
}

function baseOf(settings: Pick<Settings, 'apiBase'>): string {
  return settings.apiBase.trim().replace(/\/+$/, '');
}

async function apiRequest(
  settings: Pick<Settings, 'apiBase' | 'token'>,
  path: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
) {
  const response = await fetchImpl(`${baseOf(settings)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${settings.token}`,
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    /* keep empty object; error shape will be reported as failed */
  }
  return { response, json };
}

function retryAfterOf(response: Response): number {
  const raw = response.headers?.get?.('retry-after');
  const seconds = raw ? Number(raw) : NaN;
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 60;
}

export async function ingestPage(
  settings: Settings,
  body: unknown,
  idemKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CaptureOutcome> {
  try {
    const { response, json } = await apiRequest(
      settings,
      '/api/v1/ingest/batch',
      { method: 'POST', body: JSON.stringify(body), headers: { 'idempotency-key': idemKey } },
      fetchImpl,
    );
    if (response.status === 429) return { status: 'rate_limited', retryAfter: retryAfterOf(response) };
    if (!response.ok || json.ok === false) return { status: 'failed', error: String(json.message ?? `HTTP ${response.status}`) };
    const result = json as BatchResult;
    if (result.imported > 0) return { status: 'captured', result };
    if (result.skipped > 0) return { status: 'skipped', result };
    return { status: 'failed', error: 'No item was imported' };
  } catch (error) {
    return { status: 'failed', error: String(error) };
  }
}

export async function createLinkItem(
  settings: Settings,
  body: unknown,
  idemKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<WriteOutcome> {
  try {
    const { response, json } = await apiRequest(
      settings,
      '/api/v1/items',
      { method: 'POST', body: JSON.stringify(body), headers: { 'idempotency-key': idemKey } },
      fetchImpl,
    );
    if (response.status === 429) return { ok: false, status: 429, retryAfter: retryAfterOf(response) };
    if (!response.ok || json.ok === false) return { ok: false, status: response.status, error: String(json.message ?? `HTTP ${response.status}`) };
    const item = json.item as { id?: string } | undefined;
    return { ok: true, status: response.status, itemId: item?.id };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

export async function listContexts(
  settings: Settings,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; contexts: ContextSummary[]; error?: string }> {
  try {
    const { response, json } = await apiRequest(settings, '/api/v1/contexts', { method: 'GET' }, fetchImpl);
    if (!response.ok || json.ok === false) return { ok: false, contexts: [], error: `HTTP ${response.status}` };
    const raw = (json.contexts ?? []) as Array<Record<string, unknown>>;
    return {
      ok: true,
      contexts: raw.map((c) => ({
        id: String(c.id ?? ''),
        title: String(c.title ?? ''),
        subject: String(c.subject ?? ''),
        member_ids: Array.isArray(c.member_ids) ? c.member_ids.map(String) : [],
      })),
    };
  } catch (error) {
    return { ok: false, contexts: [], error: String(error) };
  }
}

export async function getItem(
  settings: Settings,
  itemId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; item?: ItemSummary }> {
  try {
    const { response, json } = await apiRequest(
      settings,
      `/api/v1/items/${encodeURIComponent(itemId)}`,
      { method: 'GET' },
      fetchImpl,
    );
    if (!response.ok || json.ok === false) return { ok: false };
    const raw = json.item as Record<string, unknown> | undefined;
    if (!raw) return { ok: false };
    return {
      ok: true,
      item: {
        id: String(raw.id ?? itemId),
        title: String(raw.title ?? ''),
        type: String(raw.type ?? ''),
      },
    };
  } catch {
    return { ok: false };
  }
}

export async function addContextMember(
  settings: Settings,
  contextId: string,
  itemId: string,
  idemKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<WriteOutcome> {
  try {
    const { response, json } = await apiRequest(
      settings,
      `/api/v1/contexts/${encodeURIComponent(contextId)}/members`,
      { method: 'POST', body: JSON.stringify({ item_id: itemId }), headers: { 'idempotency-key': idemKey } },
      fetchImpl,
    );
    if (response.status === 429) return { ok: false, status: 429, retryAfter: retryAfterOf(response) };
    if (!response.ok || json.ok === false) return { ok: false, status: response.status, error: String(json.message ?? `HTTP ${response.status}`) };
    return { ok: true, status: response.status };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}
