import { describe, expect, it, vi } from 'vitest';
import { addContextMember, createLinkItem, ingestPage, listContexts } from '../src/lib/gsc.ts';
import { DEFAULT_SETTINGS } from '../src/lib/types.ts';

const settings = { ...DEFAULT_SETTINGS, token: 'pat-1' };

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

describe('capture API client', () => {
  it('maps a successful batch to captured and returns item ids', async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => jsonResponse(201, {
      ok: true, imported: 1, skipped: 0, item_ids: ['raw_1'],
    }));
    const out = await ingestPage(settings, { docs: [] }, 'idem-1', fetchMock as unknown as typeof fetch);
    expect(out.status).toBe('captured');
    expect(out.result?.item_ids).toEqual(['raw_1']);
    const init = (fetchMock.mock.calls[0][1] ?? {}) as RequestInit;
    expect((init.headers as Record<string, string>)['idempotency-key']).toBe('idem-1');
  });

  it('maps skipped batches', async () => {
    const fetchMock = async () => jsonResponse(201, { ok: true, imported: 0, skipped: 1, item_ids: [] });
    const out = await ingestPage(settings, {}, 'idem-2', fetchMock as unknown as typeof fetch);
    expect(out.status).toBe('skipped');
  });

  it('reads Retry-After on 429', async () => {
    const fetchMock = async () => jsonResponse(429, { ok: false, message: 'Too many' }, { 'retry-after': '7' });
    const out = await ingestPage(settings, {}, 'idem-3', fetchMock as unknown as typeof fetch);
    expect(out.status).toBe('rate_limited');
    expect(out.retryAfter).toBe(7);
  });

  it('creates a link item and returns its id', async () => {
    const fetchMock = async () => jsonResponse(201, { ok: true, item: { id: 'raw_link' } });
    const out = await createLinkItem(settings, { type: 'raw.document' }, 'idem-4', fetchMock as unknown as typeof fetch);
    expect(out.ok).toBe(true);
    expect(out.itemId).toBe('raw_link');
  });

  it('adds a context member', async () => {
    const fetchMock = async () => jsonResponse(200, { ok: true, context: { id: 'ctx_1' } });
    const out = await addContextMember(settings, 'ctx_1', 'raw_1', 'idem-5', fetchMock as unknown as typeof fetch);
    expect(out.ok).toBe(true);
  });

  it('maps context summaries', async () => {
    const fetchMock = async () => jsonResponse(200, {
      ok: true,
      contexts: [{ id: 'ctx_1', title: 'Research', subject: 'Topic', member_ids: ['raw_1'] }],
    });
    const out = await listContexts(settings, fetchMock as unknown as typeof fetch);
    expect(out.ok).toBe(true);
    expect(out.contexts).toEqual([{ id: 'ctx_1', title: 'Research', subject: 'Topic', member_ids: ['raw_1'] }]);
  });
});
