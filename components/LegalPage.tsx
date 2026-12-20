import type { ReactNode } from 'react';
import { AuthShell } from '@/components/auth/AuthShell';

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <AuthShell title={title} back={{ href: '/', label: 'Home' }}>
      <div className="grid gap-4 text-[15px] leading-relaxed text-stone-700 [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-stone-900">{children}</div>
    </AuthShell>
  );
}
