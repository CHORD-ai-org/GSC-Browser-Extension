import type { Settings } from './types.ts';

export async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function dedupeKey(url: string, text: string): Promise<string> {
  return `sha256:${await sha256(`${url}\n${text}`)}`;
}

export async function externalIdOf(url: string): Promise<string> {
  return `browser:${await sha256(url)}`;
}

export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

export async function buildBatchBody(
  settings: Settings,
  input: { title: string; text: string; url: string; sessionId: string },
) {
  return {
    group: { client: 'manual', project: 'browser-extension', session_id: input.sessionId },
    docs: [{
      title: input.title,
      content_text: input.text,
      url: input.url,
      captured_at: new Date().toISOString(),
      external_id: await externalIdOf(input.url),
    }],
  };
}
