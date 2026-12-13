import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useI18n } from '../i18n/context.tsx';
import type { ContextSummary } from '../lib/types.ts';

type Props = {
  contexts: ContextSummary[];
  selectedIds: string[];
  lastIds: string[];
  remember: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggle: (id: string) => void;
  onClearDefault: () => void;
  onRememberChange: (remember: boolean) => void;
  searchRef?: RefObject<HTMLInputElement | null>;
};

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`chevron ${open ? 'chevron--open' : ''}`}
      viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d="M6 9.5l6 6 6-6" />
    </svg>
  );
}

export default function ContextPicker({
  contexts,
  selectedIds,
  lastIds,
  remember,
  open,
  onOpenChange,
  onToggle,
  onClearDefault,
  onRememberChange,
  searchRef,
}: Props) {
  const { t, n } = useI18n();
  const [query, setQuery] = useState('');
  const localRef = useRef<HTMLInputElement | null>(null);
  const inputRef = searchRef ?? localRef;

  useEffect(() => {
    if (!open) return;
    setQuery('');
    /* 抽屉是条件渲染的，输入框要等这一帧挂上再聚焦（⌘K 打开即能输入）。 */
    const timer = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(timer);
  }, [open]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return contexts;
    return contexts.filter((context) =>
      `${context.title} ${context.subject}`.toLowerCase().includes(keyword),
    );
  }, [contexts, query]);

  const selected = contexts.filter((context) => selectedIds.includes(context.id));
  const summary = selected.length === 0
    ? t('context.uncategorized')
    : selected[0].title;

  return (
    <section className="block block--context" aria-label={t('context.label')}>
      <div className="context-block-head">
        <span className="block-label block-label--blue">{t('context.label')}</span>
        {remember && lastIds.length > 0 && (
          <span className="context-remembered">{t('context.remembered')}</span>
        )}
      </div>

      <button
        type="button"
        className="context-summary"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
      >
        <span className={`context-dot ${selected.length ? 'context-dot--on' : ''}`} aria-hidden="true" />
        <span className="context-name">{summary}</span>
        {selected.length > 1 && (
          <span className="context-more">{t('context.selectedMore', { n: n(selected.length - 1) })}</span>
        )}
        <span className="context-kbd">⌘K</span>
        <Chevron open={open} />
      </button>

      {open && (
        <div className="context-drawer">
          <div className="drawer-search">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('context.search')}
              spellCheck={false}
            />
          </div>

          <div className="drawer-list">
            {!query.trim() && (
              <button
                type="button"
                className={`drawer-item ${selected.length === 0 ? 'drawer-item--active' : ''}`}
                onClick={() => {
                  for (const id of selectedIds) onToggle(id);
                }}
              >
                <span className="drawer-label">
                  <span className="check">{selected.length === 0 && <Check />}</span>
                  {t('context.uncategorized')}
                </span>
              </button>
            )}

            {contexts.length === 0 ? (
              <p className="drawer-empty">{t('context.empty')}</p>
            ) : filtered.length === 0 ? (
              <p className="drawer-empty">{t('context.noMatch')}</p>
            ) : (
              filtered.map((context) => {
                const active = selectedIds.includes(context.id);
                return (
                  <button
                    key={context.id}
                    type="button"
                    className={`drawer-item ${active ? 'drawer-item--active' : ''}`}
                    onClick={() => onToggle(context.id)}
                  >
                    <span className="drawer-label">
                      <span className={`check ${active ? 'check--on' : ''}`}>{active && <Check />}</span>
                      <span className="drawer-title">{context.title}</span>
                      {lastIds.includes(context.id) && (
                        <span className="drawer-tag">{t('context.lastUsed')}</span>
                      )}
                    </span>
                    <span className="drawer-count">{n(context.member_ids.length)}</span>
                  </button>
                );
              })
            )}
          </div>

          <div className="drawer-foot">
            <button
              type="button"
              className="remember"
              onClick={() => onRememberChange(!remember)}
              aria-pressed={remember}
            >
              <span className={`check ${remember ? 'check--on' : ''}`}>{remember && <Check />}</span>
              <span>{t('context.remember')}</span>
            </button>
            {!remember && lastIds.length > 0 ? (
              <button type="button" className="link-btn" onClick={onClearDefault}>
                {t('context.clearDefault')}
              </button>
            ) : null}
            <button type="button" className="drawer-done" onClick={() => onOpenChange(false)}>
              {t('context.done')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
