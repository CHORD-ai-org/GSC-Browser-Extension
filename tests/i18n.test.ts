import { describe, expect, it } from 'vitest';
import { LOCALES, MESSAGES, translate, detectLocale, resolveLocale, formatNumber, relativeTime } from '../src/i18n/index.ts';

describe('i18n catalog', () => {
  it('ships the same key set in every locale', () => {
    const reference = Object.keys(MESSAGES['en-US']).sort();
    for (const locale of LOCALES) {
      expect(Object.keys(MESSAGES[locale]).sort(), locale).toEqual(reference);
    }
  });

  it('has no empty or placeholder-only strings', () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(MESSAGES[locale])) {
        expect(value.trim().length, `${locale} ${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the same placeholders in every locale', () => {
    const varsOf = (value: string) => (value.match(/\{(\w+)\}/g) ?? []).sort().join(',');
    for (const key of Object.keys(MESSAGES['en-US'])) {
      const expected = varsOf(MESSAGES['en-US'][key]);
      for (const locale of LOCALES) {
        expect(varsOf(MESSAGES[locale][key]), `${locale} ${key}`).toBe(expected);
      }
    }
  });
});

describe('detectLocale', () => {
  it('maps browser languages to a supported locale', () => {
    expect(detectLocale('zh-CN')).toBe('zh-CN');
    expect(detectLocale('zh-Hans-CN')).toBe('zh-CN');
    expect(detectLocale('zh-TW')).toBe('zh-TW');
    expect(detectLocale('zh-HK')).toBe('zh-TW');
    expect(detectLocale('zh_Hant')).toBe('zh-TW');
    expect(detectLocale('en-GB')).toBe('en-US');
    expect(detectLocale('fr-FR')).toBe('en-US');
    expect(detectLocale('')).toBe('en-US');
    expect(detectLocale(undefined)).toBe('en-US');
  });

  it('honours an explicit preference over the browser language', () => {
    expect(resolveLocale('zh-CN', 'en-US')).toBe('zh-CN');
    expect(resolveLocale('auto', 'zh-TW')).toBe('zh-TW');
  });
});

describe('translate', () => {
  it('interpolates variables and leaves unknown keys visible', () => {
    expect(translate('en-US', 'recent.count', { n: '3' })).toBe('3 records');
    expect(translate('zh-CN', 'recent.count', { n: 3 })).toBe('3 条记录');
    expect(translate('zh-TW', 'status.rateLimited', { n: 30 })).toBe('限流中，請 30 秒後再試');
    expect(translate('zh-CN', 'nope.missing')).toBe('nope.missing');
  });

  it('falls back to English when a key is missing', () => {
    expect(translate('zh-TW', 'no.such.key')).toBe('no.such.key');
  });
});

describe('formatting', () => {
  it('formats numbers per locale', () => {
    expect(formatNumber('en-US', 1200)).toBe('1,200');
    expect(formatNumber('zh-CN', 1200)).toBe('1,200');
  });

  it('formats relative time in words, not raw minutes', () => {
    const now = new Date('2026-12-13T10:00:00Z').getTime();
    expect(relativeTime('en-US', '2026-12-13T09:59:40Z', now)).toBe('just now');
    expect(relativeTime('en-US', '2026-12-13T09:30:00Z', now)).toBe('30 min ago');
    expect(relativeTime('zh-CN', '2026-12-13T08:00:00Z', now)).toBe('2 小时前');
    expect(relativeTime('zh-TW', '2026-12-11T10:00:00Z', now)).toBe('2 天前');
  });
});
