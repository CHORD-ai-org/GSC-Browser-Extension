import { useI18n } from '../i18n/context.tsx';
import type { CaptureMode, CaptureRecord } from '../lib/types.ts';

const RESULT_KEY: Record<CaptureRecord['result'], string> = {
  saved: 'result.saved',
  duplicate: 'result.duplicate',
  queued: 'result.queued',
  unclassified: 'result.unclassified',
  draft: 'result.draft',
  promoted: 'result.promoted',
  failed: 'result.failed',
  rate_limited: 'result.rateLimited',
};

const MODE_KEY: Record<CaptureMode, string> = {
  page: 'recent.modePage',
  selection: 'recent.modeSelection',
  link: 'recent.modeLink',
};

function toneOf(record: CaptureRecord): string {
  if (record.result === 'saved' || record.result === 'promoted') return 'ok';
  if (record.result === 'duplicate') return 'muted';
  if (record.result === 'queued' || record.result === 'draft') return 'warn';
  if (record.result === 'failed' || record.result === 'rate_limited') return 'bad';
  return 'muted';
}

type Props = {
  records: CaptureRecord[];
  onOpen: (record: CaptureRecord) => void;
  onManage: () => void;
};

export default function RecentCaptures({ records, onOpen, onManage }: Props) {
  const { t, n, ago, locale } = useI18n();

  return (
    <section className="block block--recent" aria-label={t('recent.label')}>
      <div className="recent-head">
        <span className="block-label block-label--green">{t('recent.label')}</span>
        {records.length > 0 && <span className="recent-count">{t('recent.count', { n: n(records.length) })}</span>}
      </div>

      {records.length === 0 ? (
        <p className="recent-empty">{t('recent.empty')}</p>
      ) : (
        <ul className="recent-list">
          {records.slice(0, 5).map((record) => {
            const mode = record.auto
              ? t('recent.modeAuto')
              : t(MODE_KEY[record.mode ?? 'page']);
            const contexts = record.contextTitles?.length
              ? record.contextTitles.join(locale === 'en-US' ? ', ' : '、')
              : t('context.uncategorizedShort');

            return (
              <li key={record.key}>
                <button
                  type="button"
                  className="recent-row"
                  onClick={() => onOpen(record)}
                  title={`${record.title} · ${record.domain} · ${t(RESULT_KEY[record.result])}`}
                >
                  <span className="recent-line">
                    <span className="recent-mode">[{mode}]</span>
                    <span className="recent-title">{record.title}</span>
                    <span className={`recent-dot recent-dot--${toneOf(record)}`} aria-hidden="true" />
                  </span>
                  <span className="recent-detail">
                    <span className="recent-contexts">{contexts}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ago(record.capturedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`recent-status recent-status--${toneOf(record)}`}>
                      {t(RESULT_KEY[record.result])}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="recent-foot">
        <button type="button" className="link-btn" onClick={onManage}>
          {t('recent.manage')}
        </button>
      </div>
    </section>
  );
}
