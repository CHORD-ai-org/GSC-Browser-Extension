import type { ConnectionStatus } from './types.ts';

const LABELS: Record<ConnectionStatus, string> = {
  checking: '检查中',
  connected: '已连接',
  unreachable: 'GSC 未启动',
  bad_token: 'Token 无效',
  cors: 'CORS 未配置',
  failed: '连接失败',
};

export function statusLabel(status: ConnectionStatus): string {
  return LABELS[status];
}
