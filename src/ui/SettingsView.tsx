import { useState, type FormEvent } from 'react';
import type { AutoConfig } from '../auto/types.ts';
import { LOCALES, LOCALE_LABELS } from '../i18n/catalog.ts';
import { useI18n } from '../i18n/context.tsx';
import type { ContextSummary, Settings } from '../lib/types.ts';
import AutoSettings from './AutoSettings.tsx';

type Props = {
  settings: Settings;
  onSave: (next: Settings) => Promise<void>;
  onBack: () => void;
  autoConfig: AutoConfig;
  contexts: ContextSummary[];
  onSaveAuto: (next: AutoConfig) => Promise<void>;
};

export default function SettingsView({
  settings,
  onSave,
  onBack,
  autoConfig,
  contexts,
  onSaveAuto,
}: Props) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<Settings>(settings);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app">
      <header className="header settings-header">
        <button className="text-button" type="button" onClick={onBack}>{t('settings.back')}</button>
        <span className="brand-text">{t('settings.title')}</span>
      </header>

      <form className="block settings-form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">{t('settings.api')}</span>
          <input
            className="mono"
            value={draft.apiBase}
            onChange={(e) => setDraft({ ...draft, apiBase: e.target.value })}
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">{t('settings.web')}</span>
          <input
            className="mono"
            value={draft.webBase}
            onChange={(e) => setDraft({ ...draft, webBase: e.target.value })}
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">{t('settings.pat')}</span>
          <input
            className="mono"
            type="password"
            value={draft.token}
            onChange={(e) => setDraft({ ...draft, token: e.target.value })}
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span className="field-label">{t('settings.language')}</span>
          <select
            value={draft.locale}
            onChange={(e) => setDraft({ ...draft, locale: e.target.value as Settings['locale'] })}
          >
            <option value="auto">{t('settings.languageAuto')}</option>
            {LOCALES.map((locale) => (
              <option value={locale} key={locale}>{LOCALE_LABELS[locale]}</option>
            ))}
          </select>
        </label>

        <button className="cta" type="submit" disabled={saving}>
          {saving ? t('settings.saving') : t('settings.save')}
        </button>
        <p className="fineprint">{t('settings.patNote')}</p>
      </form>

      <AutoSettings config={autoConfig} contexts={contexts} onSave={onSaveAuto} />
    </div>
  );
}
