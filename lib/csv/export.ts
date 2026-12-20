export const EXPORT_COLUMNS = [
  'worker_name', 'worker_email', 'client', 'shift_title', 'shift_date', 'scheduled_start', 'scheduled_end',
  'checked_in', 'checked_out', 'unpaid_break_minutes', 'total_hours', 'pay_rate',
] as const;
export type ExportRow = Record<(typeof EXPORT_COLUMNS)[number], string | number>;

/** Escape one cell: neutralise formula injection, then quote if needed. */
export function csvCell(v: unknown): string {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** UTF-8 CSV with BOM so Excel opens accents and £ correctly. */
export function toCsv(rows: ExportRow[]): string {
  const lines = [EXPORT_COLUMNS.join(','), ...rows.map((r) => EXPORT_COLUMNS.map((c) => csvCell(r[c])).join(','))];
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}
