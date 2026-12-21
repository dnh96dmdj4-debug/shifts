import { requireRole } from '@/lib/server/auth';
import { Card, PageHead, ButtonLink } from '@/components/ui';
import { ImportWorkersForm } from '@/components/admin/forms';

export const metadata = { title: 'Import workers' };
export default async function ImportWorkers() {
  await requireRole('admin');
  return (<><ButtonLink href="/admin/workers" variant="ghost" size="sm" className="-ml-2 mb-2">Workers</ButtonLink><PageHead title="Import workers" sub="Check the preview, then import. Workers can sign in straight away with their email and password." /><Card className="max-w-3xl p-5"><ImportWorkersForm /></Card></>);
}
