import type { ConnectionStatus } from './types.ts';

/** 连接状态的文案 key；翻译在 `src/i18n/catalog.ts`。 */
const KEYS: Record<ConnectionStatus, string> = {
  checking: 'header.checking',
  connected: 'header.connected',
  unreachable: 'header.unreachable',
  bad_token: 'header.badToken',
  cors: 'header.cors',
  failed: 'header.failed',
};

export function statusKey(status: ConnectionStatus): string {
  return KEYS[status];
}
