import type { CaptureRecord } from '../lib/types.ts';

function relativeTime(iso: string): string {
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return `${Math.floor(hours / 24)} 天前`;
}

/* 文案照原型 ChromeSidePanel 的词表，不自创。 */
const RESULT_LABEL: Record<CaptureRecord['result'], string> = {
  saved: '已入库',
  duplicate: '已去重跳过',
  queued: '待同步队列',
  unclassified: '暂不归类',
  draft: '草稿待整理',
  promoted: '已转正入库',
  failed: '失败',
  rate_limited: '限流',
};

type Props = {
  records: CaptureRecord[];
  onOpen: (record: CaptureRecord) => void;
};

export default function RecentCaptures({ records, onOpen }: Props) {
  return (
    <section className="section" aria-label="Recent captures">
      <div className="section-label">Recent captures</div>
      {records.length === 0 ? (
        <p className="muted">还没有捕获记录。</p>
      ) : (
        <div className="recent-list">
          {records.map((record) => (
            <button className="recent-row" type="button" key={record.key} onClick={() => onOpen(record)}>
              <span className="recent-title">{record.title}</span>
              <span className="recent-meta">
                <span className="mono">{record.domain}</span>
                <span className="muted">{relativeTime(record.capturedAt)}</span>
                <span className={`result result--${record.result}`}>{RESULT_LABEL[record.result]}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
