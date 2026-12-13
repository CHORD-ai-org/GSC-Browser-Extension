import { useI18n } from '../i18n/context.tsx';
import type { PageCaptureState, PageInfo } from '../lib/types.ts';
import SiteFavicon from './SiteFavicon.tsx';

type Props = {
  page: PageInfo | null;
  state: PageCaptureState;
};

const STATE_KEY: Record<PageCaptureState, string> = {
  not_captured: 'page.notCaptured',
  captured: 'page.captured',
  draft: 'page.draft',
  queued: 'page.queued',
  excluded: 'page.excluded',
};

export default function CurrentPage({ page, state }: Props) {
  const { t } = useI18n();

  if (page === null) {
    return (
      <section className="block block--page" aria-label="Current page">
        <p className="muted">{t('page.reading')}</p>
      </section>
    );
  }

  const tone = !page.supported || state === 'not_captured'
    ? 'idle'
    : state === 'excluded'
      ? 'muted'
      : state === 'queued'
        ? 'warn'
        : 'ok';

  return (
    <section className="block block--page" aria-label="Current page">
      <div className="page-row">
        <SiteFavicon domain={page.hostname} src={page.favicon} size={28} />
        <div className="page-main">
          <h2 className="page-title" title={page.title}>{page.title}</h2>
          <div className="page-meta">
            <span className="page-domain" title={page.url}>
              {page.supported ? page.hostname : t('page.unsupported')}
            </span>
            <span className={`page-state page-state--${tone}`}>
              <span className="page-state-dot" aria-hidden="true" />
              {t(STATE_KEY[state])}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
