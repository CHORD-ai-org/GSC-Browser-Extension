export type AutoConfig = {
  enabled: boolean;
  paused: boolean;
  allow: string[];
  exclude: string[];
  defaultContextByHost: Record<string, string>;
};

export const DEFAULT_AUTO_CONFIG: AutoConfig = {
  enabled: false,
  paused: false,
  allow: [],
  exclude: [],
  defaultContextByHost: {},
};

export type AutoResult =
  | 'captured'
  | 'skipped'
  | 'skipped_unchanged'
  | 'skipped_sensitive'
  | 'rate_limited'
  | 'failed';

export type AutoEvent = {
  url: string;
  title: string;
  at: string;
  result: AutoResult;
  reason?: string;
};

export type AutoJob = {
  tabId: number;
  url: string;
  title: string;
};

export type AutoState = {
  config: AutoConfig;
  events: AutoEvent[];
};
