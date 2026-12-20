import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

describe('service role boundary', () => {
  const files = [...walk('app'), ...walk('components'), ...walk('lib')].filter((f) => /\.tsx?$/.test(f));
  it('no client component imports the admin client', () => {
    const bad = files.filter((f) => { const s = readFileSync(f, 'utf8'); return /^['"]use client['"]/.test(s.trim()) && s.includes('supabase/admin'); });
    expect(bad).toEqual([]);
  });
  it('admin client is marked server-only', () => {
    expect(readFileSync('lib/supabase/admin.ts', 'utf8')).toContain("import 'server-only'");
  });
  it('service role key is never public', () => {
    expect(files.some((f) => readFileSync(f, 'utf8').includes('NEXT_PUBLIC_SUPABASE_SERVICE'))).toBe(false);
  });
});
