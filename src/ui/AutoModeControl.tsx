import type { AutoConfig, AutoEvent } from '../auto/types.ts';

const RESULT_LABEL: Record<AutoEvent['result'], string> = {
  captured: '已捕获',
  skipped: '已跳过',
  skipped_unchanged: '跳过（内容未变）',
  skipped_sensitive: '跳过（敏感页）',
  rate_limited: '限流中',
  failed: '失败',
};

type Props = {
  config: AutoConfig;
  lastEvent?: AutoEvent;
  onToggle: () => void;
  onOpenSettings: () => void;
};

export default function AutoModeControl({ config, lastEvent, onToggle, onOpenSettings }: Props) {
  const status = !config.enabled
    ? '手动模式'
    : config.paused
      ? '自动模式 · 已暂停'
      : lastEvent?.result === 'rate_limited'
        ? '自动模式 · 限流中'
        : '监听中 · 待命中';

  return (
    <section className="section auto-control" aria-label="Auto mode">
      <div className="auto-row">
        <button className="auto-label" type="button" onClick={onOpenSettings}>Auto Mode</button>
        <span className={`auto-status ${config.enabled && !config.paused ? 'auto-status--live' : ''}`}>{status}</span>
        <button
          className={`switch ${config.enabled ? 'switch--on' : ''}`}
          type="button"
          role="switch"
          aria-checked={config.enabled}
          aria-label="Auto Mode"
          onClick={onToggle}
        >
          <span className="switch-knob" />
        </button>
      </div>
      {config.enabled && config.allow.length === 0 && (
        <p className="muted auto-note">还没有允许域名，不会自动捕获。</p>
      )}
      {lastEvent && (
        <p className="muted auto-last">
          最近：{RESULT_LABEL[lastEvent.result]} · {lastEvent.title || lastEvent.url}
        </p>
      )}
    </section>
  );
}
