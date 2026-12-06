import { describe, expect, it } from 'vitest';
import { eligibility, normalizeHost, originPatternsForHost } from '../../src/auto/rules.ts';
import { DEFAULT_AUTO_CONFIG, type AutoConfig } from '../../src/auto/types.ts';

const config: AutoConfig = {
  ...DEFAULT_AUTO_CONFIG,
  enabled: true,
  allow: ['docs.example.com'],
  exclude: ['mail.example.com'],
};

describe('auto rules', () => {
  it('normalizes host input', () => {
    expect(normalizeHost('https://Docs.Example.com/a')).toBe('docs.example.com');
    expect(normalizeHost('docs.example.com:443')).toBe('docs.example.com');
    expect(normalizeHost('localhost')).toBe('localhost');
    expect(normalizeHost('not a host')).toBeNull();
  });

  it('requests both schemes for a host', () => {
    expect(originPatternsForHost('docs.example.com')).toEqual([
      'https://docs.example.com/*',
      'http://docs.example.com/*',
    ]);
  });

  it('allows only listed hosts', () => {
    expect(eligibility('https://docs.example.com/a', config)).toEqual({ ok: true, host: 'docs.example.com' });
    expect(eligibility('https://blog.docs.example.com/a', config).ok).toBe(false);
    expect(eligibility('https://docs.example.com/a', { ...config, allow: [] }).ok).toBe(false);
  });

  it('lets exclude beat allow', () => {
    expect(eligibility('https://mail.example.com/a', config)).toEqual({ ok: false, reason: 'excluded' });
  });

  it('skips unsupported and sensitive urls', () => {
    expect(eligibility('chrome://settings', config)).toEqual({ ok: false, reason: 'unsupported' });
    expect(eligibility('https://docs.example.com/login', config)).toEqual({ ok: false, reason: 'sensitive' });
  });
});
