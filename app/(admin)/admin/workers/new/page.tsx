import { requireRole } from '@/lib/server/auth';
import { Card, PageHead, ButtonLink } from '@/components/ui';
import { AddWorkerForm } from '@/components/admin/forms';

export const metadata = { title: 'Add worker' };
export default async function NewWorker() {
  await requireRole('admin');
  return (<><ButtonLink href="/admin/workers" variant="ghost" size="sm" className="-ml-2 mb-2">Workers</ButtonLink><PageHead title="Add worker" /><Card className="max-w-lg p-5"><AddWorkerForm /></Card></>);
}
