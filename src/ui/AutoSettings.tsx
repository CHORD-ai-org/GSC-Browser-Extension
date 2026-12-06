import { useState } from 'react';
import { normalizeHost, originPatternsForHost } from '../auto/rules.ts';
import type { AutoConfig } from '../auto/types.ts';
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
      setMessage(`保存失败：${String(error)}`);
    } finally {
      setSaving(false);
    }
  };

  const addAllow = async () => {
    const normalized = normalizeHost(host);
    if (!normalized) {
      setMessage('域名格式不对，例如 docs.example.com');
      return;
    }
    if (draft.allow.includes(normalized)) {
      setMessage('该域名已在允许列表');
      return;
    }
    if (!(await ensurePermissions(normalized))) {
      setMessage('未授权，域名未添加');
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
      setMessage('域名格式不对');
      return;
    }
    if (draft.exclude.includes(normalized)) {
      setMessage('该域名已在排除列表');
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
    <section className="section auto-settings" aria-label="Auto settings">
      <div className="context-head">
        <span className="section-label">Auto Mode · 设置</span>
        <span className="muted">{saving ? '保存中…' : draft.paused ? '已暂停' : '运行中'}</span>
      </div>

      <button
        className="text-button auto-pause"
        type="button"
        onClick={() => void persist({ ...draft, paused: !draft.paused })}
        disabled={saving}
      >
        {draft.paused ? '恢复自动捕获' : '暂停自动捕获'}
      </button>

      <label className="field">
        <span className="section-label">允许域名</span>
        <div className="inline-input">
          <input
            className="mono"
            value={host}
            placeholder="docs.example.com"
            onChange={(event) => setHost(event.target.value)}
            spellCheck={false}
          />
          <button className="text-button" type="button" onClick={() => void addAllow()} disabled={saving}>添加</button>
        </div>
      </label>

      {draft.allow.length === 0 ? (
        <p className="muted">还没有允许域名。Auto 开启也不会捕获。</p>
      ) : (
        <div className="auto-host-list">
          {draft.allow.map((item) => (
            <div className="auto-host-row" key={item}>
              <span className="mono auto-host">{item}</span>
              <select
                value={draft.defaultContextByHost[item] ?? ''}
                onChange={(event) => void setDefaultContext(item, event.target.value)}
                disabled={saving}
              >
                <option value="">无默认 Context</option>
                {contexts.map((context) => (
                  <option value={context.id} key={context.id}>{context.title}</option>
                ))}
              </select>
              <button className="text-button" type="button" onClick={() => void removeAllow(item)} disabled={saving}>移除</button>
            </div>
          ))}
        </div>
      )}

      <label className="field auto-exclude">
        <span className="section-label">排除域名</span>
        <div className="inline-input">
          <input
            className="mono"
            value={excluded}
            placeholder="mail.example.com"
            onChange={(event) => setExcluded(event.target.value)}
            spellCheck={false}
          />
          <button className="text-button" type="button" onClick={() => void addExclude()} disabled={saving}>添加</button>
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
                移除
              </button>
            </div>
          ))}
        </div>
      )}

      {message && <p className="muted">{message}</p>}
      <p className="muted note">添加域名时会请求该站权限；只捕获整页，不采选区、表单或密码。</p>
    </section>
  );
}
