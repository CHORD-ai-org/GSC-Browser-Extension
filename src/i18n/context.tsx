import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { formatNumber, relativeTime, translate, type Locale, type Vars } from './index.ts';

export type I18n = {
  locale: Locale;
  t: (key: string, vars?: Vars) => string;
  n: (value: number) => string;
  ago: (iso: string) => string;
};

const fallback: I18n = {
  locale: 'en-US',
  t: (key, vars) => translate('en-US', key, vars),
  n: (value) => formatNumber('en-US', value),
  ago: (iso) => relativeTime('en-US', iso),
};

const I18nContext = createContext<I18n>(fallback);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18n>(() => ({
    locale,
    t: (key, vars) => translate(locale, key, vars),
    n: (value) => formatNumber(locale, value),
    ago: (iso) => relativeTime(locale, iso),
  }), [locale]);

  /* 让屏幕阅读器/断行按真实界面语言走，而不是 index.html 里写死的 zh-CN。 */
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
