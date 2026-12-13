import { createContext, useContext, useMemo, type ReactNode } from 'react';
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

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
