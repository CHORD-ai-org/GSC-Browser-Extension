import { describe, expect, it } from 'vitest';
import { hostnameOf, pageInfo } from '../src/lib/page.ts';

describe('page helpers', () => {
  it('extracts hostname from http(s) urls', () => {
    expect(hostnameOf('https://docs.example.com/a?b=1')).toBe('docs.example.com');
  });

  it('rejects internal and malformed urls', () => {
    expect(hostnameOf('chrome://settings')).toBeNull();
    expect(hostnameOf('about:blank')).toBeNull();
    expect(hostnameOf('not a url')).toBeNull();
  });

  it('marks unsupported pages without throwing', () => {
    const info = pageInfo('', 'chrome://extensions');
    expect(info.supported).toBe(false);
    expect(info.hostname).toBe('');
    expect(info.title).toBe('Untitled');
  });
});
