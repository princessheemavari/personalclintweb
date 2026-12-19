import { requireAdminPage } from '@/lib/auth-guards';
import { AdminMessagesClient } from '@/components/admin/AdminMessagesClient';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  await requireAdminPage();
  return <AdminMessagesClient />;
}
