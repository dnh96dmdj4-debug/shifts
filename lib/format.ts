import { TZ } from './env';

const d = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o });
export const fmtDay = (iso: string) => d({ weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
export const fmtTime = (iso: string) => d({ hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
export const fmtDate = (iso: string) => d({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
export const fmtDateTime = (iso: string) => `${fmtDate(iso)} ${fmtTime(iso)}`;
export const gbp = (n: number) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Number(n) || 0);

/** Convert a London wall-clock date and time ("2026-12-21", "14:00") into a UTC ISO string. */
export function londonToIso(date: string, time: string): string {
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = d({ hour: '2-digit', minute: '2-digit', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(guess)
    .reduce<Record<string, string>>((a, p) => ((a[p.type] = p.value), a), {});
  const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
  return new Date(guess.getTime() - (shown - guess.getTime())).toISOString();
}

/** Monday 00:00 London of the week containing `ref`, as a yyyy-mm-dd string. */
export function weekStart(ref = new Date()): string {
  const parts = d({ year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(ref);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday'));
  const base = new Date(Date.UTC(+get('year'), +get('month') - 1, +get('day')));
  base.setUTCDate(base.getUTCDate() - wd);
  return base.toISOString().slice(0, 10);
}
