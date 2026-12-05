import { describe, expect, it } from 'vitest';
import { getItem } from '../src/lib/gsc.ts';
import { gscLink, itemPath } from '../src/lib/contextLinks.ts';
import { DEFAULT_SETTINGS } from '../src/lib/types.ts';

const settings = { ...DEFAULT_SETTINGS, token: 'pat-1' };

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('context access client', () => {
  it('maps item summary for related resources', async () => {
    const fetchMock = async () => jsonResponse(200, {
      ok: true,
      item: { id: 'raw_1', title: 'A page', type: 'raw.document' },
    });
    const out = await getItem(settings, 'raw_1', fetchMock as unknown as typeof fetch);
    expect(out.ok).toBe(true);
    expect(out.item).toEqual({ id: 'raw_1', title: 'A page', type: 'raw.document' });
  });

  it('returns ok:false for a missing item', async () => {
    const fetchMock = async () => jsonResponse(404, { ok: false, kind: 'not_found' });
    const out = await getItem(settings, 'raw_missing', fetchMock as unknown as typeof fetch);
    expect(out.ok).toBe(false);
    expect(out.item).toBeUndefined();
  });

  it('chooses the right GSC route by item type', () => {
    expect(itemPath('raw.document')).toBe('/raw/');
    expect(itemPath('object.concept')).toBe('/objects/');
  });

  it('builds links without double slashes', () => {
    expect(gscLink('http://localhost:5174/', '/contexts/ctx_1')).toBe('http://localhost:5174/contexts/ctx_1');
  });
});
