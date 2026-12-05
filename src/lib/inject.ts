export type ExtractPayload = {
  ok: boolean;
  title: string;
  text: string;
  url: string;
  selected: boolean;
  reason?: string;
};

export async function extractFromTab(
  tabId: number,
  kind: 'page' | 'selection',
): Promise<ExtractPayload> {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content/extract.js'] });
  const type = kind === 'page' ? 'GSC_EXTRACT_PAGE' : 'GSC_EXTRACT_SELECTION';
  return chrome.tabs.sendMessage(tabId, { type }) as Promise<ExtractPayload>;
}
