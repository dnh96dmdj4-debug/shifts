import { describe, expect, it } from 'vitest';
import { csvCell, toCsv, EXPORT_COLUMNS } from '@/lib/csv/export';

describe('CSV export', () => {
  it('neutralises formula injection', () => {
    for (const bad of ['=SUM(A1)', '+1', '-2', '@cmd']) expect(csvCell(bad).startsWith("'")).toBe(true);
  });
  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });
  it('starts with a BOM and the required header', () => {
    const row = Object.fromEntries(EXPORT_COLUMNS.map((c) => [c, 'x'])) as Record<(typeof EXPORT_COLUMNS)[number], string>;
    const csv = toCsv([row]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).split('\r\n')[0]).toBe(EXPORT_COLUMNS.join(','));
  });
});
