import 'server-only';
import webpush from 'web-push';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { APP_URL } from '@/lib/env';

type Note = { type: string; title: string; body: string; url?: string; dedupeKey?: string };

function inQuietHours(start: string | null, end: string | null, now = new Date()): boolean {
  if (!start || !end) return false;
  const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
  return start <= end ? t >= start && t < end : t >= start || t < end;
}

/**
 * Store an in-app notification, then send Web Push and email (fallback).
 * dedupeKey makes repeat calls a no-op, so retries never double-send.
 * Bodies must never contain money amounts or other personal data.
 */
export async function notify(profileIds: string[], n: Note) {
  if (!profileIds.length) return;
  const db = supabaseAdmin();
  const vapidOk = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
  if (vapidOk)
    webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);

  for (const id of profileIds) {
    const key = n.dedupeKey ? `${n.dedupeKey}:${id}` : null;
    const { error } = await db.from('notifications').insert({ profile_id: id, type: n.type, title: n.title, body: n.body, dedupe_key: key });
    if (error) continue; // duplicate key => already sent

    const [{ data: prefs }, { data: subs }, { data: prof }] = await Promise.all([
      db.from('notification_preferences').select('*').eq('profile_id', id).maybeSingle(),
      db.from('push_subscriptions').select('id, endpoint, keys').eq('profile_id', id),
      db.from('profiles').select('email').eq('id', id).maybeSingle(),
    ]);
    const quiet = inQuietHours(prefs?.quiet_start ?? null, prefs?.quiet_end ?? null);
    const payload = JSON.stringify({ title: n.title, body: n.body, url: n.url ?? '/shifts' });

    if (vapidOk && !quiet && prefs?.push_enabled !== false) {
      for (const s of subs ?? []) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys as { p256dh: string; auth: string } }, payload, { TTL: 3600 });
        } catch (e: unknown) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('id', s.id);
        }
      }
    }
    if (process.env.RESEND_API_KEY && prof?.email && prefs?.email_enabled !== false) {
      await sendEmail(prof.email, n.title, `${n.body}\n\nOpen Rota: ${APP_URL}${n.url ?? '/shifts'}`).catch(() => {});
    }
  }
}

export async function sendEmail(to: string, subject: string, text: string) {
  if (!process.env.RESEND_API_KEY) return;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? 'Rota <onboarding@resend.dev>', to, subject, text }),
  });
  if (!res.ok) throw new Error(`Email failed: ${res.status}`);
}
