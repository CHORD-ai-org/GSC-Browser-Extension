import { useCallback, useEffect, useState } from 'react';
import { probe } from '../lib/gsc.ts';
import { pageInfo } from '../lib/page.ts';
import { loadSettings, saveSettings } from '../lib/storage.ts';
import { DEFAULT_SETTINGS, type ConnectionStatus, type PageInfo, type Settings } from '../lib/types.ts';
import CurrentPage from '../ui/CurrentPage.tsx';
import Header from '../ui/Header.tsx';
import SettingsView from '../ui/SettingsView.tsx';

export default function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<ConnectionStatus>('checking');
  const [page, setPage] = useState<PageInfo | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const refresh = useCallback(async (next: Settings) => {
    setStatus('checking');
    setStatus(await probe(next));
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const stored = await loadSettings();
      if (!alive) return;
      setSettings(stored);
      await refresh(stored);
    })();

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (alive && tab) setPage(pageInfo(tab.title ?? '', tab.url ?? ''));
    });

    return () => { alive = false; };
  }, [refresh]);

  const onSave = async (next: Settings) => {
    await saveSettings(next);
    setSettings(next);
    setShowSettings(false);
    await refresh(next);
  };

  if (showSettings) {
    return <SettingsView settings={settings} onSave={onSave} onBack={() => setShowSettings(false)} />;
  }

  return (
    <div className="app">
      <Header status={status} onSettings={() => setShowSettings(true)} />
      <CurrentPage page={page} />
      <p className="muted note">采集功能将在下一阶段开放。</p>
    </div>
  );
}
