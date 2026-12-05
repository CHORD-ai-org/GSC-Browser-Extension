import { describe, expect, it } from 'vitest';
import { buildBatchBody, dedupeKey, externalIdOf, newIdempotencyKey, sha256 } from '../src/lib/capture.ts';
import { DEFAULT_SETTINGS } from '../src/lib/types.ts';

describe('capture helpers', () => {
  it('hashes deterministically', async () => {
    expect(await sha256('abc')).toBe(await sha256('abc'));
    expect(await sha256('abc')).not.toBe(await sha256('abd'));
  });

  it('derives a stable external id from URL', async () => {
    const id = await externalIdOf('https://docs.example.com/a');
    expect(id).toMatch(/^browser:[0-9a-f]{64}$/);
    expect(id).toBe(await externalIdOf('https://docs.example.com/a'));
  });

  it('changes dedupe key when text changes', async () => {
    const url = 'https://docs.example.com/a';
    const first = await dedupeKey(url, 'body one');
    const second = await dedupeKey(url, 'body two');
    expect(first).not.toBe(second);
  });

  it('builds a v1 batch body with explicit external id', async () => {
    const body = await buildBatchBody(DEFAULT_SETTINGS, {
      title: 'A page',
      text: 'body',
      url: 'https://docs.example.com/a',
      sessionId: 'device-1',
    });
    expect(body.group).toEqual({ client: 'manual', project: 'browser-extension', session_id: 'device-1' });
    expect(body.docs[0].external_id).toMatch(/^browser:/);
    expect(body.docs[0].content_text).toBe('body');
    expect(body.docs[0].url).toBe('https://docs.example.com/a');
  });

  it('creates unique idempotency keys', () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });
});
