import { describe, expect, it } from 'vitest';
import { hostOf, originPatternOf, sensitivePath } from '../src/lib/permissions.ts';

describe('permission helpers', () => {
  it('extracts host and origin pattern from http(s) urls', () => {
    expect(hostOf('https://docs.example.com/a?b=1')).toBe('docs.example.com');
    expect(originPatternOf('https://docs.example.com/a')).toBe('https://docs.example.com/*');
  });

  it('rejects internal urls', () => {
    expect(hostOf('chrome://settings')).toBeNull();
    expect(originPatternOf('about:blank')).toBeNull();
  });

  it('detects sensitive paths', () => {
    expect(sensitivePath('https://bank.example/login?next=/')).toBe(true);
    expect(sensitivePath('https://bank.example/payment/confirm')).toBe(true);
    expect(sensitivePath('https://docs.example.com/article')).toBe(false);
  });
});
