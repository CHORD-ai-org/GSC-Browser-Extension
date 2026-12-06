import { runAutoCapture } from '../auto/orchestrator.ts';
import { createScheduler } from '../auto/scheduler.ts';
import { loadAutoConfig } from '../auto/store.ts';
import type { AutoJob } from '../auto/types.ts';

// Clicking the toolbar icon opens the Side Panel, never a popup.
void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

const scheduler = createScheduler(async (job: AutoJob) => {
  await runAutoCapture(job);
});

async function enqueue(tabId: number, url: string | undefined, title?: string) {
  if (!url) return;
  const config = await loadAutoConfig();
  if (!config.enabled || config.paused) return;

  let resolvedTitle = title ?? '';
  if (!resolvedTitle) {
    try {
      resolvedTitle = (await chrome.tabs.get(tabId)).title ?? '';
    } catch {
      /* tab may be gone */
    }
  }
  scheduler.schedule({ tabId, url, title: resolvedTitle });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    void enqueue(tabId, tab.url, tab.title);
  }
});

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  void enqueue(details.tabId, details.url);
});
