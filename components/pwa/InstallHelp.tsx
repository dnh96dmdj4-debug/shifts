'use client';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallHelp() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [mode, setMode] = useState<'installed' | 'ios' | 'android' | 'other'>('other');
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) return setMode('installed');
    setMode(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'android');
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  if (mode === 'installed') return <p className="text-sm text-stone-500">Rota is installed on this device.</p>;
  if (mode === 'ios')
    return (
      <ol className="grid list-decimal gap-1 pl-5 text-sm text-stone-700">
        <li>Open this page in Safari.</li>
        <li>Tap the Share button.</li>
        <li>Tap Add to Home Screen, then Add.</li>
      </ol>
    );
  return evt ? (
    <Button variant="primary" full onClick={async () => { await evt.prompt(); setEvt(null); }}>Install app</Button>
  ) : (
    <p className="text-sm text-stone-700">In Chrome, open the menu (three dots) and tap Install app or Add to Home screen.</p>
  );
}
