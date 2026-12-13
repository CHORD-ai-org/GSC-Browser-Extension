import type { PageInfo } from './types.ts';

export function hostnameOf(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.hostname || null;
  } catch {
    return null;
  }
}

export function pageInfo(
  title: string,
  url: string,
  tabId?: number,
  favicon?: string,
): PageInfo {
  const hostname = hostnameOf(url);
  return {
    title: title.trim() || 'Untitled',
    url,
    hostname: hostname ?? '',
    supported: hostname !== null,
    tabId,
    favicon: favicon && /^(https?:|data:image\/)/.test(favicon) ? favicon : undefined,
  };
}
