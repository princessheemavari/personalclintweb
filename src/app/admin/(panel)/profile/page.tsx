import { requireAdminPage } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { DEFAULT_PROFILE } from '@/lib/constants';
import { AdminProfileClient } from '@/components/admin/AdminProfileClient';

export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  await requireAdminPage();
  const profile = await prisma.profile.findUnique({ where: { id: 'main' } });

  return (
    <AdminProfileClient
      initialProfile={
        profile ?? {
          ...DEFAULT_PROFILE,
          mainPhotoStorageKey: null,
        }
      }
    />
  );
}
