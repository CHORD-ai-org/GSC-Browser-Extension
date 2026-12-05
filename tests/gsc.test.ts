import { describe, expect, it } from 'vitest';
import { probe } from '../src/lib/gsc.ts';

const response = (status: number, body: string) =>
  ({ status, text: async () => body }) as unknown as Response;

const settings = { apiBase: 'http://127.0.0.1:8788/', token: 'pat' };

describe('probe', () => {
  it('reports connected on a valid v1 response', async () => {
    const fetchMock = async () => response(200, '{"ok":true,"items":[]}');
    expect(await probe(settings, fetchMock as unknown as typeof fetch)).toBe('connected');
  });

  it('reports bad_token on 401', async () => {
    const fetchMock = async () => response(401, '{"ok":false}');
    expect(await probe(settings, fetchMock as unknown as typeof fetch)).toBe('bad_token');
  });

  it('reports cors on 403 with origin message', async () => {
    const fetchMock = async () => response(403, '{"ok":false,"message":"Origin not allowed"}');
    expect(await probe(settings, fetchMock as unknown as typeof fetch)).toBe('cors');
  });

  it('reports unreachable when fetch throws', async () => {
    const fetchMock = async () => { throw new Error('offline'); };
    expect(await probe(settings, fetchMock as unknown as typeof fetch)).toBe('unreachable');
  });

  it('reports failed on other statuses', async () => {
    const fetchMock = async () => response(503, '{"ok":false}');
    expect(await probe(settings, fetchMock as unknown as typeof fetch)).toBe('failed');
  });

  it('reports failed without a token', async () => {
    const fetchMock = async () => response(200, '{"ok":true}');
    expect(await probe({ apiBase: settings.apiBase, token: '' }, fetchMock as unknown as typeof fetch)).toBe('failed');
  });
});
