import { DEFAULT_LOCALE, LOCALES, MESSAGES, type Locale } from './catalog.ts';

export { LOCALES, LOCALE_LABELS, MESSAGES, type Locale } from './catalog.ts';

export type Vars = Record<string, string | number>;

/**
 * 浏览器语言 → 支持的三语。
 * zh-TW / zh-HK / zh-MO / zh-Hant 走繁体；其余 zh* 走简体；en* 与非中文一律英文。
 */
export function detectLocale(uiLanguage: string | undefined | null): Locale {
  const tag = (uiLanguage ?? '').trim().toLowerCase().replace(/_/g, '-');
  if (!tag) return DEFAULT_LOCALE;
  if (tag.startsWith('zh')) {
    return /hant|tw|hk|mo/.test(tag) ? 'zh-TW' : 'zh-CN';
  }
  if (tag.startsWith('en')) return 'en-US';
  return DEFAULT_LOCALE;
}

export function resolveLocale(preference: 'auto' | Locale, uiLanguage: string | undefined): Locale {
  return preference === 'auto' ? detectLocale(uiLanguage) : preference;
}

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}

/** 缺词条时回落到英文，再回落到 key 本身——宁可露 key，也不显示空白。 */
export function translate(locale: Locale, key: string, vars?: Vars): string {
  const table = MESSAGES[locale] ?? MESSAGES[DEFAULT_LOCALE];
  const template = table[key] ?? MESSAGES[DEFAULT_LOCALE][key] ?? key;
  return interpolate(template, vars);
}

const LOCALE_TAG: Record<Locale, string> = {
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  'en-US': 'en-US',
};

export function formatNumber(locale: Locale, value: number): string {
  try {
    return new Intl.NumberFormat(LOCALE_TAG[locale]).format(value);
  } catch {
    return String(value);
  }
}

/** 相对时间也走词表，避免中文里混进 "min ago"。 */
export function relativeTime(locale: Locale, iso: string, now = Date.now()): string {
  const captured = new Date(iso).getTime();
  if (!Number.isFinite(captured)) return '';
  const minutes = Math.max(0, Math.floor((now - captured) / 60_000));
  if (minutes < 1) return translate(locale, 'time.justNow');
  if (minutes < 60) return translate(locale, 'time.minutesAgo', { n: formatNumber(locale, minutes) });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return translate(locale, 'time.hoursAgo', { n: formatNumber(locale, hours) });
  return translate(locale, 'time.daysAgo', { n: formatNumber(locale, Math.floor(hours / 24)) });
}
