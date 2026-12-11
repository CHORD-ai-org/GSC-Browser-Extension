/**
 * 离线队列（S1）— 离线时捕获不丢，重连后自动同步。
 *
 * 两条铁律：
 *  1. **幂等键在入队时生成，flush 时复用**。重新生成会让后端把它当成新条目 → 重复入库。
 *  2. **判据是「连接探针失败」，不是 `navigator.onLine`**。后端挂了但网络通的情况常见，
 *     那时 `onLine` 为 true，队列不会触发，用户会以为存进去了。
 *
 * 只存必要字段 + 正文前 4KB：`chrome.storage.local` 配额约 10MB，长文全部塞进去会撑爆。
 */
import type { CaptureMode } from './types.ts';

const KEY = 'gsc.queue';
/** 正文超过这个长度就截断，只留够后端做摘要的部分。 */
const MAX_TEXT = 4096;
/** 队列上限；超了丢最旧的，避免配额爆掉后连入队都失败。 */
const MAX_ENTRIES = 50;

export type QueueKind = 'batch' | 'link';

export type QueuedCapture = {
  /** 入队时生成，flush 复用（幂等） */
  key: string;
  kind: QueueKind;
  /** 发给后端的原始 body（正文已截断） */
  body: unknown;
  title: string;
  url: string;
  domain: string;
  mode: CaptureMode;
  queuedAt: string;
};

function truncateBody(body: unknown): unknown {
  const record = body as { docs?: Array<{ content_text?: string }> } | null;
  if (!record?.docs?.length) return body;
  return {
    ...record,
    docs: record.docs.map((doc) => {
      const text = doc.content_text ?? '';
      return text.length > MAX_TEXT
        ? { ...doc, content_text: `${text.slice(0, MAX_TEXT)}\n…[离线入队时截断]` }
        : doc;
    }),
  };
}

export async function readQueue(): Promise<QueuedCapture[]> {
  const stored = await chrome.storage.local.get(KEY);
  const list = stored[KEY] as QueuedCapture[] | undefined;
  return Array.isArray(list) ? list : [];
}

async function writeQueue(list: QueuedCapture[]): Promise<void> {
  await chrome.storage.local.set({ [KEY]: list });
}

/** 入队。返回队列当前长度，供 UI 显示「待同步 N 条」。 */
export async function enqueue(input: Omit<QueuedCapture, 'queuedAt' | 'key'> & { key?: string }): Promise<number> {
  const list = await readQueue();
  const entry: QueuedCapture = {
    ...input,
    key: input.key ?? crypto.randomUUID(),
    body: truncateBody(input.body),
    queuedAt: new Date().toISOString(),
  };
  const next = [...list, entry].slice(-MAX_ENTRIES);
  await writeQueue(next);
  return next.length;
}

export async function clearQueue(): Promise<void> {
  await writeQueue([]);
}

export type FlushOutcome = {
  sent: number;
  /** 因幂等/去重被后端跳过的数量（仍算成功，条目要从队列删掉） */
  skipped: number;
  failed: number;
  /** 失败后队列里还剩几条 */
  remaining: number;
  /** 最后一次失败的原始错误，供 UI 显示 */
  lastError?: string;
};

/**
 * 逐条冲刷。成功的（含被去重跳过的）出队，失败的留下等下次。
 * 顺序执行，不并发：后端 rate limit 是 10/min，并发只会更快撞墙。
 */
export async function flushQueue(
  send: (entry: QueuedCapture) => Promise<{ ok: boolean; skipped?: boolean; error?: string }>,
): Promise<FlushOutcome> {
  const list = await readQueue();
  if (list.length === 0) return { sent: 0, skipped: 0, failed: 0, remaining: 0 };

  const keep: QueuedCapture[] = [];
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let lastError: string | undefined;

  for (const entry of list) {
    let outcome: { ok: boolean; skipped?: boolean; error?: string };
    try {
      outcome = await send(entry);
    } catch (error) {
      outcome = { ok: false, error: String(error) };
    }
    if (outcome.ok) {
      if (outcome.skipped) skipped += 1;
      else sent += 1;
      continue;
    }
    failed += 1;
    lastError = outcome.error;
    keep.push(entry);
  }

  await writeQueue(keep);
  return { sent, skipped, failed, remaining: keep.length, lastError };
}
