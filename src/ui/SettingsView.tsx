import { useState, type FormEvent } from 'react';
import type { AutoConfig } from '../auto/types.ts';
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
      <header className="header">
        <button className="text-button" type="button" onClick={onBack}>← 返回</button>
        <span className="wordmark">Settings</span>
      </header>
      <form className="section settings" onSubmit={submit}>
        <label className="field">
          <span className="section-label">GSC API</span>
          <input
            className="mono"
            value={draft.apiBase}
            onChange={(e) => setDraft({ ...draft, apiBase: e.target.value })}
            spellCheck={false}
          />
        </label>
        <label className="field">
          <span className="section-label">GSC Web</span>
          <input
            className="mono"
            value={draft.webBase}
            onChange={(e) => setDraft({ ...draft, webBase: e.target.value })}
            spellCheck={false}
          />
        </label>
        <label className="field">
          <span className="section-label">PAT（需要 rw）</span>
          <input
            className="mono"
            type="password"
            value={draft.token}
            onChange={(e) => setDraft({ ...draft, token: e.target.value })}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <button className="primary" type="submit" disabled={saving}>
          {saving ? '保存中…' : '保存'}
        </button>
        <p className="muted note">PAT 只存在本机浏览器存储，不会同步到云端。</p>
      </form>
      <AutoSettings config={autoConfig} contexts={contexts} onSave={onSaveAuto} />
    </div>
  );
}
