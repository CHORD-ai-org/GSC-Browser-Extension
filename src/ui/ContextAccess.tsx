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
  const open = (path: string) => {
    void chrome.tabs.create({ url: gscLink(webBase, path) });
  };

  return (
    <section className="section" aria-label="Context access">
      <div className="context-head">
        <span className="section-label">Contexts · 最近使用</span>
        <button className="text-button" type="button" onClick={() => open('/contexts')}>查看全部</button>
      </div>
      {contexts.length === 0 ? (
        <p className="muted">GSC 中还没有 Context。</p>
      ) : (
        <div className="context-access-list">
          {contexts.map((context) => (
            <div
              className={`context-access-row ${selectedId === context.id ? 'context-access-row--active' : ''}`}
              key={context.id}
            >
              <div className="context-access-line">
                <button className="context-access-main" type="button" onClick={() => onSelect(context.id)}>
                  <span className="context-access-title">{context.title}</span>
                  <span className="context-access-subject muted">{context.subject}</span>
                </button>
                <button
                  className="text-button"
                  type="button"
                  onClick={() => open(`/contexts/${encodeURIComponent(context.id)}`)}
                >
                  在 GSC 打开
                </button>
              </div>
              {selectedId === context.id && (
                <div className="related-list">
                  {relatedLoading ? (
                    <span className="muted">加载资源…</span>
                  ) : related.length === 0 ? (
                    <span className="muted">这个 Context 还没有材料</span>
                  ) : (
                    related.map((item) => (
                      <button
                        className="related-row"
                        type="button"
                        key={item.id}
                        onClick={() => open(`${itemPath(item.type)}${encodeURIComponent(item.id)}`)}
                      >
                        <span className="related-title">{item.title}</span>
                        <span className="mono">{item.type}</span>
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
