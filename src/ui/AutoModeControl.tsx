import { useI18n } from '../i18n/context.tsx';
import type { AutoConfig, AutoEvent } from '../auto/types.ts';

const RESULT_KEY: Record<AutoEvent['result'], string> = {
  captured: 'result.saved',
  skipped: 'result.duplicate',
  skipped_unchanged: 'result.duplicate',
  skipped_sensitive: 'result.skipped',
  rate_limited: 'result.rateLimited',
  failed: 'result.failed',
};

type Props = {
  config: AutoConfig;
  lastEvent?: AutoEvent;
  host: string;
  onToggle: () => void;
  onTogglePause: () => void;
  onAllowHost: () => void;
  onExcludeHost: () => void;
  onOpenSettings: () => void;
};

export default function AutoModeControl({
  config,
  lastEvent,
  host,
  onToggle,
  onTogglePause,
  onAllowHost,
  onExcludeHost,
  onOpenSettings,
}: Props) {
  const { t } = useI18n();
  const excluded = Boolean(host) && config.exclude.includes(host);
  const matched = Boolean(host) && config.allow.includes(host);
  const live = config.enabled && !config.paused && !excluded;

  const status = !config.enabled
    ? t('auto.off')
    : config.paused
      ? t('auto.paused')
      : excluded
        ? t('auto.excluded')
        : lastEvent?.result === 'rate_limited'
          ? t('result.rateLimited')
          : matched
            ? t('auto.watchingRule')
            : t('auto.watching');

  const note = excluded
    ? t('auto.noteExcluded', { host })
    : matched
      ? t('auto.noteMatched')
      : t('auto.noteNoRule', { host: host || '—' });

  return (
    <section
      className={`block ${config.enabled ? 'block--auto' : 'block--auto-off'}`}
      aria-label={t('auto.label')}
    >
      <div className="auto-row">
        <span className={`auto-name ${live ? 'auto-name--live' : ''}`}>{t('auto.label')}</span>
        <span
          className={`auto-status ${
            !config.enabled ? 'auto-status--off' : config.paused ? 'auto-status--paused' : live ? 'auto-status--live' : ''
          }`}
        >
          {status}
        </span>
        <button
          className={`switch ${config.enabled ? 'switch--on' : ''}`}
          type="button"
          role="switch"
          aria-checked={config.enabled}
          aria-label={t('auto.label')}
          onClick={onToggle}
        >
          <span className="switch-knob" />
        </button>
      </div>

      <p className="auto-note">{note}</p>

      {config.enabled && config.allow.length === 0 && !excluded && (
        <p className="auto-note auto-note--warn">{t('auto.noAllow')}</p>
      )}

      <div className="auto-actions">
        {config.enabled && (
          <button type="button" className="link-btn" onClick={onTogglePause}>
            {config.paused ? t('auto.resume') : t('auto.pause')}
          </button>
        )}
        {excluded ? (
          <button type="button" className="link-btn" onClick={onAllowHost}>
            {t('auto.allowSite')}
          </button>
        ) : (
          <button type="button" className="link-btn link-btn--danger" onClick={onExcludeHost} disabled={!host}>
            {t('auto.excludeSite')}
          </button>
        )}
        {!matched && !excluded && (
          <button type="button" className="link-btn" onClick={onAllowHost} disabled={!host}>
            {t('auto.addRule')}
          </button>
        )}
        <button type="button" className="link-btn link-btn--muted" onClick={onOpenSettings}>
          {t('auto.manage')}
        </button>
      </div>

      {lastEvent && (
        <p className="auto-last">
          {t('auto.last', {
            result: t(RESULT_KEY[lastEvent.result]),
            title: lastEvent.title || lastEvent.url,
          })}
        </p>
      )}
    </section>
  );
}
