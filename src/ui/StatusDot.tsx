import type { ConnectionStatus } from '../lib/types.ts';

export default function StatusDot({ status }: { status: ConnectionStatus }) {
  return <span className={`dot dot--${status}`} aria-hidden="true" />;
}
