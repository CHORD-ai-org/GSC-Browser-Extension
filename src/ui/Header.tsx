import { statusKey } from '../lib/errorLabel.ts';
import type { ConnectionStatus } from '../lib/types.ts';
import { useI18n } from '../i18n/context.tsx';

type Props = {
  status: ConnectionStatus;
  hasToken: boolean;
  shortcutsOpen: boolean;
  onToggleShortcuts: () => void;
  onSettings: () => void;
};

function WifiIcon({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      {off ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M3 8.5a15 15 0 0 1 4.4-2.2M20.8 8.2A15 15 0 0 0 8.6 5.5M6.5 12.2a9 9 0 0 1 2-1" />
          <path d="M9.3 15.7a4.5 4.5 0 0 1 4.6-.4" />
        </>
      ) : (
        <>
          <path d="M3 8.5a15 15 0 0 1 18 0" />
          <path d="M6.5 12.2a10 10 0 0 1 11 0" />
          <path d="M9.6 15.6a5 5 0 0 1 4.8 0" />
          <circle cx="12" cy="18.6" r="1" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

export default function Header({
  status,
  hasToken,
  shortcutsOpen,
  onToggleShortcuts,
  onSettings,
}: Props) {
  const { t } = useI18n();
  const connected = status === 'connected';
  const pending = status === 'checking';

  return (
    <header className="header">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">G</span>
        <span className="brand-text">GSC</span>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className={`hbtn ${hasToken ? '' : 'hbtn--warn'}`}
          onClick={onSettings}
          title={t(hasToken ? 'header.bound' : 'header.unbound')}
        >
          <span className={`pat-dot ${hasToken ? 'pat-dot--on' : ''}`} aria-hidden="true">
            {hasToken ? 'G' : ''}
          </span>
          <span className="hbtn-label">{t(hasToken ? 'header.bound' : 'header.unbound')}</span>
        </button>

        <span
          className={`conn ${connected ? 'conn--on' : pending ? 'conn--wait' : 'conn--off'}`}
          title={t(statusKey(status))}
        >
          <span className="conn-dot" aria-hidden="true" />
          <WifiIcon off={!connected} />
          <span className="conn-label">{t(statusKey(status))}</span>
        </span>

        <button
          type="button"
          className={`hbtn hbtn--icon ${shortcutsOpen ? 'hbtn--active' : ''}`}
          onClick={onToggleShortcuts}
          aria-label={t('header.shortcuts')}
          aria-expanded={shortcutsOpen}
          title={t('header.shortcuts')}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <rect x="2.5" y="6" width="19" height="12" rx="2" />
            <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8" />
          </svg>
        </button>

        <button
          type="button"
          className="hbtn hbtn--icon"
          onClick={onSettings}
          aria-label={t('header.settings')}
          title={t('header.settings')}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.08A1.7 1.7 0 0 0 8.94 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.08A1.7 1.7 0 0 0 4.6 8.94a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.08A1.7 1.7 0 0 0 15.06 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.08A1.7 1.7 0 0 0 19.4 15Z" />
          </svg>
        </button>
      </div>
    </header>
  );
}
