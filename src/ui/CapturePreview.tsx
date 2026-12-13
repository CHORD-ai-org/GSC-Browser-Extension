import { useI18n } from '../i18n/context.tsx';
import type { CaptureMode } from '../lib/types.ts';

export type Draft = {
  mode: CaptureMode;
  title: string;
  url: string;
  text: string;
  selected: boolean;
};

const MODE_KEY: Record<CaptureMode, string> = {
  page: 'preview.modePage',
  selection: 'preview.modeSelection',
  link: 'preview.modeLink',
};

/** 捕获预览：作为 Capture 区块内的 inset well，不单独成卡（照原型）。 */
export default function CapturePreview({ draft, contextTitles }: { draft: Draft; contextTitles: string[] }) {
  const { t, n, locale } = useI18n();
  const joiner = t('preview.toContexts', {
    names: contextTitles.join(locale === 'en-US' ? ', ' : '、'),
  });

  return (
    <div className="well preview-well" aria-label={t('preview.label')}>
      <div className="preview-head">
        <span className="preview-mode">{t(MODE_KEY[draft.mode])}</span>
        <span className="preview-chars">
          {draft.mode === 'link' ? t('preview.linkOnly') : t('preview.chars', { n: n(draft.text.length) })}
        </span>
      </div>
      <div className="preview-title" title={draft.title}>{draft.title}</div>
      <div className="preview-url" title={draft.url}>{draft.url}</div>
      <div className="preview-meta">
        {contextTitles.length ? joiner : t('preview.noContext')}
      </div>
    </div>
  );
}
