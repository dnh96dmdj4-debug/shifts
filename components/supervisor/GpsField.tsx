'use client';
import { useEffect, useState } from 'react';

/** Optionally records location accuracy. Never blocks the check-in. */
export function GpsField() {
  const [acc, setAcc] = useState('');
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((p) => setAcc(String(Math.round(p.coords.accuracy))), () => {}, { timeout: 5000, maximumAge: 60000 });
  }, []);
  return <input type="hidden" name="gps" value={acc} />;
}
