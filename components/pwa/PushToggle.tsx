'use client';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { savePushSubscription } from '@/lib/actions/worker';

const toKey = (b64: string) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export function PushToggle({ vapidKey }: { vapidKey: string }) {
  const [state, setState] = useState<'unsupported' | 'default' | 'granted' | 'denied' | 'working'>('default');
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !vapidKey) setState('unsupported');
    else setState(Notification.permission as 'default' | 'granted' | 'denied');
  }, [vapidKey]);
  const enable = async () => {
    setState('working');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return setState(perm as 'denied' | 'default');
    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(vapidKey) }));
    await savePushSubscription(sub.toJSON());
    setState('granted');
  };
  if (state === 'unsupported') return <p className="text-sm text-stone-500">Phone alerts need the app installed. On iPhone, add Rota to your Home Screen first.</p>;
  if (state === 'denied') return <p className="text-sm text-stone-500">Alerts are blocked. Allow them in your browser settings for this site.</p>;
  if (state === 'granted')
    return <Button variant="secondary" full onClick={enable}>Alerts are on for this device. Refresh</Button>;
  return (
    <div className="grid gap-2">
      <p className="text-sm text-stone-600">Get an alert when new shifts that suit you are posted, and when bookings are approved.</p>
      <Button variant="primary" full onClick={enable} disabled={state === 'working'}>Turn on alerts</Button>
    </div>
  );
}
