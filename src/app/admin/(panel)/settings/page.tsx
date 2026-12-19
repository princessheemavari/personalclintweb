import { requireAdminPage } from '@/lib/auth-guards';
import { getSiteSettings } from '@/lib/data';
import { AdminSettingsClient } from '@/components/admin/AdminSettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const settings = await getSiteSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
