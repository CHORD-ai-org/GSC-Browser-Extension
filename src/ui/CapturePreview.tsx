import type { CaptureMode } from '../lib/types.ts';

export type Draft = {
  mode: CaptureMode;
  title: string;
  url: string;
  text: string;
  selected: boolean;
};

export default function CapturePreview({ draft, contextTitles }: { draft: Draft; contextTitles: string[] }) {
  return (
    <section className="section preview" aria-label="Capture preview">
      <div className="section-label">Preview</div>
      <div className="page-title" title={draft.title}>{draft.title}</div>
      <div className="preview-url mono" title={draft.url}>{draft.url}</div>
      <div className="preview-meta">
        <span>{draft.mode === 'link' ? '仅保存链接' : `${draft.text.length} 字`}</span>
        <span className="muted">{contextTitles.length ? `→ ${contextTitles.join('、')}` : '无 Context'}</span>
      </div>
    </section>
  );
}
