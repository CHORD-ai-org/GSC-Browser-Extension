import { useState } from 'react';
import { normalizeHost, originPatternsForHost } from '../auto/rules.ts';
import type { AutoConfig } from '../auto/types.ts';
import { useI18n } from '../i18n/context.tsx';
import { hasOriginPermission, requestOriginPermission } from '../lib/permissions.ts';
import type { ContextSummary } from '../lib/types.ts';

type Props = {
  config: AutoConfig;
  contexts: ContextSummary[];
  onSave: (next: AutoConfig) => Promise<void>;
};

async function ensurePermissions(host: string): Promise<boolean> {
  const results = await Promise.all(originPatternsForHost(host).map(async (origin) => {
    if (await hasOriginPermission(origin)) return true;
    return requestOriginPermission(origin);
  }));
  return results.every(Boolean);
}

export default function AutoSettings({ config, contexts, onSave }: Props) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<AutoConfig>(config);
  const [host, setHost] = useState('');
  const [excluded, setExcluded] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const persist = async (next: AutoConfig) => {
    setSaving(true);
    try {
      await onSave(next);
      setDraft(next);
      setMessage('');
    } catch (error) {
      setMessage(t('settings.saveFailed', { error: String(error) }));
    } finally {
      setSaving(false);
    }
  };

  const addAllow = async () => {
    const normalized = normalizeHost(host);
    if (!normalized) {
      setMessage(t('settings.hostInvalid'));
      return;
    }
    if (draft.allow.includes(normalized)) {
      setMessage(t('settings.alreadyAllow'));
      return;
    }
    if (!(await ensurePermissions(normalized))) {
      setMessage(t('settings.noPermission'));
      return;
    }
    await persist({ ...draft, allow: [...draft.allow, normalized] });
    setHost('');
  };

  const removeAllow = async (target: string) => {
    const defaults = Object.fromEntries(
      Object.entries(draft.defaultContextByHost).filter(([key]) => key !== target),
    );
    await persist({ ...draft, allow: draft.allow.filter((item) => item !== target), defaultContextByHost: defaults });
  };

  const addExclude = async () => {
    const normalized = normalizeHost(excluded);
    if (!normalized) {
      setMessage(t('settings.hostInvalid'));
      return;
    }
    if (draft.exclude.includes(normalized)) {
      setMessage(t('settings.alreadyExclude'));
      return;
    }
    await persist({ ...draft, exclude: [...draft.exclude, normalized] });
    setExcluded('');
  };

  const setDefaultContext = async (target: string, contextId: string) => {
    const defaults = { ...draft.defaultContextByHost };
    if (contextId) defaults[target] = contextId;
    else delete defaults[target];
    await persist({ ...draft, defaultContextByHost: defaults });
  };

  return (
    <section className="block auto-settings" aria-label={t('settings.autoSection')}>
      <div className="context-block-head">
        <span className="block-label block-label--pink">{t('settings.autoSection')}</span>
        <span className="auto-settings-state">
          {saving ? t('settings.saving') : draft.paused ? t('settings.paused') : t('settings.running')}
        </span>
      </div>

      <button
        className="link-btn auto-settings-pause"
        type="button"
        onClick={() => void persist({ ...draft, paused: !draft.paused })}
        disabled={saving}
      >
        {draft.paused ? t('settings.resumeAuto') : t('settings.pauseAuto')}
      </button>

      <label className="field">
        <span className="field-label">{t('settings.allowHosts')}</span>
        <div className="inline-input">
          <input
            className="mono"
            value={host}
            placeholder="docs.example.com"
            onChange={(event) => setHost(event.target.value)}
            spellCheck={false}
          />
          <button className="text-button" type="button" onClick={() => void addAllow()} disabled={saving}>
            {t('settings.add')}
          </button>
        </div>
      </label>

      {draft.allow.length === 0 ? (
        <p className="fineprint">{t('settings.noAllowYet')}</p>
      ) : (
        <div className="auto-host-list">
          {draft.allow.map((item) => (
            <div className="auto-host-row" key={item}>
              <span className="mono auto-host">{item}</span>
              <select
                value={draft.defaultContextByHost[item] ?? ''}
                onChange={(event) => void setDefaultContext(item, event.target.value)}
                disabled={saving}
                aria-label={item}
              >
                <option value="">{t('settings.noDefaultContext')}</option>
                {contexts.map((context) => (
                  <option value={context.id} key={context.id}>{context.title}</option>
                ))}
              </select>
              <button className="text-button" type="button" onClick={() => void removeAllow(item)} disabled={saving}>
                {t('settings.remove')}
              </button>
            </div>
          ))}
        </div>
      )}

      <label className="field auto-exclude">
        <span className="field-label">{t('settings.excludeHosts')}</span>
        <div className="inline-input">
          <input
            className="mono"
            value={excluded}
            placeholder="mail.example.com"
            onChange={(event) => setExcluded(event.target.value)}
            spellCheck={false}
          />
          <button className="text-button" type="button" onClick={() => void addExclude()} disabled={saving}>
            {t('settings.add')}
          </button>
        </div>
      </label>

      {draft.exclude.length > 0 && (
        <div className="auto-exclude-list">
          {draft.exclude.map((item) => (
            <div className="auto-exclude-row" key={item}>
              <span className="mono">{item}</span>
              <button
                className="text-button"
                type="button"
                onClick={() => void persist({ ...draft, exclude: draft.exclude.filter((value) => value !== item) })}
                disabled={saving}
              >
                {t('settings.remove')}
              </button>
            </div>
          ))}
        </div>
      )}

      {message && <p className="fineprint fineprint--warn">{message}</p>}
      <p className="fineprint">{t('settings.autoNote')}</p>
    </section>
  );
}
