'use client';
import { useEffect } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

/**
 * Links sent from the Supabase dashboard (password recovery, invite, magic link) put the session
 * in the URL fragment, which the server never sees. Pick it up here and continue to set-password.
 */
export function HashSession() {
  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.slice(1));
    const access_token = h.get('access_token');
    const refresh_token = h.get('refresh_token');
    if (!access_token || !refresh_token) return;
    const type = h.get('type');
    supabaseBrowser()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        history.replaceState(null, '', window.location.pathname);
        if (!error) window.location.replace(type === 'recovery' || type === 'invite' ? '/set-password' : '/');
      });
  }, []);
  return null;
}
