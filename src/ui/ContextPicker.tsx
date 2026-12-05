import type { ContextSummary } from '../lib/types.ts';

type Props = {
  contexts: ContextSummary[];
  selectedIds: string[];
  lastIds: string[];
  onToggle: (id: string) => void;
  onClearDefault: () => void;
};

export default function ContextPicker({ contexts, selectedIds, lastIds, onToggle, onClearDefault }: Props) {
  return (
    <section className="section" aria-label="Add to Context">
      <div className="context-head">
        <span className="section-label">Add to Context · 可选</span>
        {lastIds.length > 0 && (
          <button className="text-button" type="button" onClick={onClearDefault}>清除默认</button>
        )}
      </div>
      {contexts.length === 0 ? (
        <p className="muted">GSC 中没有可选择的 Context。</p>
      ) : (
        <div className="context-list">
          {contexts.map((context) => (
            <label className="context-row" key={context.id}>
              <input
                type="checkbox"
                checked={selectedIds.includes(context.id)}
                onChange={() => onToggle(context.id)}
              />
              <span className="context-name">{context.title}</span>
              {lastIds.includes(context.id) && <span className="context-last muted">上次使用</span>}
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
