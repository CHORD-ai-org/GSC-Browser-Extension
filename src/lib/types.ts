export type ConnectionStatus =
  | 'checking'
  | 'connected'
  | 'unreachable'
  | 'bad_token'
  | 'cors'
  | 'failed';

export type Settings = {
  apiBase: string;
  webBase: string;
  token: string;
};

export const DEFAULT_SETTINGS: Settings = {
  apiBase: 'http://127.0.0.1:8788',
  webBase: 'http://localhost:5174',
  token: '',
};

export type PageInfo = {
  title: string;
  url: string;
  hostname: string;
  supported: boolean;
};
