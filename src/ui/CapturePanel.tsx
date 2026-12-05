import type { CaptureMode } from '../lib/types.ts';

const MODES: Array<{ id: CaptureMode; label: string }> = [
  { id: 'page', label: 'Page' },
  { id: 'selection', label: 'Selection' },
  { id: 'link', label: 'Link' },
];

type Props = {
  mode: CaptureMode;
  onMode: (mode: CaptureMode) => void;
};

export default function CapturePanel({ mode, onMode }: Props) {
  return (
    <section className="section" aria-label="Capture mode">
      <div className="section-label">Capture</div>
      <div className="segmented">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`segment ${mode === item.id ? 'segment--active' : ''}`}
            onClick={() => onMode(item.id)}
            aria-pressed={mode === item.id}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}
