export function itemPath(type: string): string {
  return type.startsWith('object.') ? '/objects/' : '/raw/';
}

export function gscLink(webBase: string, path: string): string {
  return `${webBase.replace(/\/+$/, '')}${path}`;
}
