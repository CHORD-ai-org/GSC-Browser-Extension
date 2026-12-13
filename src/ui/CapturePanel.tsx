import { useI18n } from '../i18n/context.tsx';
import type { CaptureMode } from '../lib/types.ts';
import CapturePreview, { type Draft } from './CapturePreview.tsx';

type Props = {
  mode: CaptureMode;
  onMode: (mode: CaptureMode) => void;
  draft: Draft | null;
  contextTitles: string[];
  notice: string;
  busy: boolean;
  canCapture: boolean;
  onCapture: () => void;
};

function ModeIcon({ mode }: { mode: CaptureMode }) {
  if (mode === 'selection') {
    return (
      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 4h6M9 20h6M4 9v6M20 9v6" />
        <path d="M8 8h8v8H8z" opacity=".45" />
      </svg>
    );
  }
  if (mode === 'link') {
    return (
      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 13.5a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 0 0-5.7-5.7L11 6.8" />
        <path d="M14 10.5a4 4 0 0 0-5.7 0L6 12.8a4 4 0 0 0 5.7 5.7l1.3-1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </svg>
  );
}

const MODES: Array<{ id: CaptureMode; labelKey: string }> = [
  { id: 'page', labelKey: 'capture.modePage' },
  { id: 'selection', labelKey: 'capture.modeSelection' },
  { id: 'link', labelKey: 'capture.modeLink' },
];

const CTA_KEY: Record<CaptureMode, string> = {
  page: 'capture.ctaPage',
  selection: 'capture.ctaSelection',
  link: 'capture.ctaLink',
};

export default function CapturePanel({
  mode,
  onMode,
  draft,
  contextTitles,
  notice,
  busy,
  canCapture,
  onCapture,
}: Props) {
  const { t } = useI18n();

  return (
    <section className="block block--capture" aria-label={t('capture.label')}>
      <div className="capture-head">
        <span className="block-label block-label--blue">{t('capture.label')}</span>
        <span className="kbd-hint" title={t('capture.modeKeys')}>1·2·3</span>
        <div className="segmented-pill" role="group" aria-label={t('capture.label')}>
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`seg ${mode === item.id ? 'seg--active' : ''}`}
              onClick={() => onMode(item.id)}
              aria-pressed={mode === item.id}
            >
              <ModeIcon mode={item.id} />
              <span>{t(item.labelKey)}</span>
            </button>
          ))}
        </div>
      </div>

      {draft ? (
        <CapturePreview draft={draft} contextTitles={contextTitles} />
      ) : mode === 'selection' ? (
        <p className="capture-hint">{t('capture.selectionHint')}</p>
      ) : null}

      <p className={`status-line ${busy ? 'status-line--busy' : ''}`} role="status" aria-live="polite">
        {notice}
      </p>

      <button className="cta" type="button" disabled={!canCapture} onClick={onCapture}>
        <span>{busy ? t('status.capturing') : t(CTA_KEY[mode])}</span>
        <kbd className="cta-kbd">⌘⏎</kbd>
      </button>
    </section>
  );
}
