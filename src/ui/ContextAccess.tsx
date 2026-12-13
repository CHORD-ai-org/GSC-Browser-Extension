import { useI18n } from '../i18n/context.tsx';
import { gscLink, itemPath } from '../lib/contextLinks.ts';
import type { ItemSummary } from '../lib/gsc.ts';
import type { ContextSummary } from '../lib/types.ts';

type Props = {
  contexts: ContextSummary[];
  selectedId?: string;
  related: ItemSummary[];
  relatedLoading: boolean;
  webBase: string;
  onSelect: (id: string) => void;
};

export default function ContextAccess({
  contexts,
  selectedId,
  related,
  relatedLoading,
  webBase,
  onSelect,
}: Props) {
  const { t, n } = useI18n();

  const open = (path: string) => {
    void chrome.tabs.create({ url: gscLink(webBase, path) });
  };

  return (
    <section className="block block--contexts" aria-label={t('contexts.label')}>
      <div className="context-block-head">
        <span className="block-label block-label--green">{t('contexts.label')}</span>
        <button className="link-btn" type="button" onClick={() => open('/contexts')}>
          {t('contexts.viewAll')}
        </button>
      </div>

      {contexts.length === 0 ? (
        <p className="recent-empty">{t('contexts.empty')}</p>
      ) : (
        <div className="contexts-list">
          {contexts.map((context) => (
            <div
              className={`contexts-row ${selectedId === context.id ? 'contexts-row--active' : ''}`}
              key={context.id}
            >
              <button className="contexts-main" type="button" onClick={() => onSelect(context.id)}>
                <span className="contexts-title">{context.title}</span>
                <span className="contexts-subject">{context.subject}</span>
              </button>
              <span className="contexts-count">{n(context.member_ids.length)}</span>
              <button
                className="link-btn"
                type="button"
                onClick={() => open(`/contexts/${encodeURIComponent(context.id)}`)}
              >
                {t('contexts.open')}
              </button>

              {selectedId === context.id && (
                <div className="related-list">
                  {relatedLoading ? (
                    <span className="related-empty">{t('contexts.loading')}</span>
                  ) : related.length === 0 ? (
                    <span className="related-empty">{t('contexts.noItems')}</span>
                  ) : (
                    related.map((item) => (
                      <button
                        className="related-row"
                        type="button"
                        key={item.id}
                        onClick={() => open(`${itemPath(item.type)}${encodeURIComponent(item.id)}`)}
                      >
                        <span className="related-title">{item.title}</span>
                        <span className="related-type">{item.type}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
