'use client';

import { useEffect, useState } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

export function InstallExperience({ settingsOpen }: { settingsOpen: boolean }) {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [guide, setGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'other'>('other');

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    const ua = navigator.userAgent;
    const iosDevice = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const iosSafari = iosDevice && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    setPlatform(iosSafari ? 'ios' : /Android/.test(ua) ? 'android' : 'other');
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); setGuide(false); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!settingsOpen || dismissed || installed || (platform === 'other' && !prompt)) return null;

  async function install() {
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
      setPrompt(null);
    } else setGuide(value => !value);
  }

  return <aside className="install-card" aria-label="Install ONICE">
    <button className="install-close" aria-label="Dismiss install information" onClick={() => setDismissed(true)}>×</button>
    <div className="eyebrow">YOUR PERSONAL SPACE, READY TO KEEP</div>
    <h2>Install ONICE</h2>
    {platform === 'ios' && guide
      ? <div className="install-guide"><p>Open the <strong>Share</strong> menu in Safari, then choose <strong>Add to Home Screen</strong>.</p><span>Safari · Share ↑ · Add to Home Screen</span></div>
      : platform === 'android' && guide && !prompt
        ? <div className="install-guide"><p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p></div>
        : <p className="sub">Keep your YUNA space close, with a standalone window and private data on this device.</p>}
    <button className="button" onClick={install}>{prompt ? 'Install ONICE' : platform === 'ios' ? 'How to add to Home Screen' : 'Install from browser menu'}</button>
  </aside>;
}
