const SENSITIVE = /(?:^|\/)(?:login|signin|sign-in|auth|password|account|checkout|payment)(?:\/|$|\?)/i;

export function hostOf(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.hostname || null;
  } catch {
    return null;
  }
}

export function originPatternOf(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return `${url.protocol}//${url.host}/*`;
  } catch {
    return null;
  }
}

export function sensitivePath(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    return SENSITIVE.test(url.pathname);
  } catch {
    return false;
  }
}

export function hasOriginPermission(origin: string): Promise<boolean> {
  return chrome.permissions.contains({ origins: [origin] });
}

export function requestOriginPermission(origin: string): Promise<boolean> {
  return chrome.permissions.request({ origins: [origin] });
}
