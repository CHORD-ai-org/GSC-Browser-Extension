import { useI18n } from '../i18n/context.tsx';

type Props = {
  onClose: () => void;
};

function Kbd({ children }: { children: string }) {
  return <kbd className="kbd">{children}</kbd>;
}

export default function ShortcutsPanel({ onClose }: Props) {
  const { t } = useI18n();

  return (
    <section className="shortcuts" aria-label={t('shortcuts.title')}>
      <div className="shortcuts-head">
        <span>{t('shortcuts.title')}</span>
        <button
          type="button"
          className="shortcuts-close"
          onClick={onClose}
          aria-label={t('shortcuts.close')}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className="shortcuts-grid">
        <div className="shortcut">
          <span>{t('shortcuts.switchMode')}</span>
          <span className="shortcut-keys"><Kbd>1</Kbd><Kbd>2</Kbd><Kbd>3</Kbd></span>
        </div>
        <div className="shortcut">
          <span>{t('shortcuts.capture')}</span>
          <span className="shortcut-keys"><Kbd>⌘ ⏎</Kbd></span>
        </div>
        <div className="shortcut">
          <span>{t('shortcuts.searchContext')}</span>
          <span className="shortcut-keys"><Kbd>⌘ K</Kbd></span>
        </div>
        <div className="shortcut">
          <span>{t('shortcuts.openSettings')}</span>
          <span className="shortcut-keys"><Kbd>⌘ ,</Kbd></span>
        </div>
      </div>
    </section>
  );
}
