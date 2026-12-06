import { hostOf, sensitivePath } from '../lib/permissions.ts';
import type { AutoConfig } from './types.ts';

export type Eligibility =
  | { ok: true; host: string }
  | { ok: false; reason: 'unsupported' | 'excluded' | 'not_allowed' | 'sensitive' };

export function normalizeHost(input: string): string | null {
  const raw = input.trim().toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
  if (!raw || !/^[a-z0-9.-]+$/.test(raw)) return null;
  if (raw !== 'localhost' && !raw.includes('.')) return null;
  return raw;
}

export function originPatternsForHost(host: string): string[] {
  return [`https://${host}/*`, `http://${host}/*`];
}

export function eligibility(url: string, config: AutoConfig): Eligibility {
  const host = hostOf(url);
  if (!host) return { ok: false, reason: 'unsupported' };
  if (config.exclude.includes(host)) return { ok: false, reason: 'excluded' };
  if (!config.allow.includes(host)) return { ok: false, reason: 'not_allowed' };
  if (sensitivePath(url)) return { ok: false, reason: 'sensitive' };
  return { ok: true, host };
}
