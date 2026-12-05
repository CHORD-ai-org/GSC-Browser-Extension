import type { ConnectionStatus, Settings } from './types.ts';

/**
 * Phase 1 probe only. Uses the frozen read surface; no write, no capture.
 * Kept as a pure-ish function so tests can inject fetch.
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
