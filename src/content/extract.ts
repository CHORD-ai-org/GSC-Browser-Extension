import { Readability } from '@mozilla/readability';

type ExtractResponse = {
  ok: boolean;
  title: string;
  text: string;
  url: string;
  selected: boolean;
  reason?: 'sensitive' | 'empty' | 'extract_failed';
};

function cleanedDocument(): Document {
  const clone = document.cloneNode(true) as Document;
  clone.querySelectorAll('input, textarea, select, script, style, nav, footer, aside, form').forEach((node) => node.remove());
  return clone;
}

function contextFor(selection: string): string {
  const body = document.body?.innerText ?? '';
  const at = body.indexOf(selection);
  if (at < 0) return '';
  const before = body.slice(Math.max(0, at - 120), at);
  const after = body.slice(at + selection.length, at + selection.length + 120);
  return `${before} — ${after}`.trim();
}

chrome.runtime.onMessage.addListener((message: { type?: string }, _sender, sendResponse: (response: ExtractResponse) => void) => {
  if (message?.type === 'GSC_EXTRACT_PAGE') {
    if (document.querySelectorAll('input[type=password]').length > 0) {
      sendResponse({ ok: false, title: '', text: '', url: location.href, selected: false, reason: 'sensitive' });
      return true;
    }
    try {
      const article = new Readability(cleanedDocument()).parse();
      const text = article?.textContent?.trim() ?? '';
      if (!text) {
        sendResponse({ ok: false, title: document.title, text: '', url: location.href, selected: false, reason: 'empty' });
        return true;
      }
      sendResponse({
        ok: true,
        title: article?.title || document.title || '',
        text,
        url: location.href,
        selected: false,
      });
    } catch {
      sendResponse({ ok: false, title: document.title, text: '', url: location.href, selected: false, reason: 'extract_failed' });
    }
    return true;
  }

  if (message?.type === 'GSC_EXTRACT_SELECTION') {
    const selection = window.getSelection()?.toString().trim() ?? '';
    if (!selection) {
      sendResponse({ ok: false, title: document.title, text: '', url: location.href, selected: true, reason: 'empty' });
      return true;
    }
    const surrounding = contextFor(selection);
    const text = surrounding ? `${selection}\n\n上下文：${surrounding}` : selection;
    sendResponse({ ok: true, title: document.title || '', text, url: location.href, selected: true });
    return true;
  }

  return false;
});
