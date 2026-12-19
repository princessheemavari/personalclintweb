import { requireAdminPage } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { AdminPhotosClient } from '@/components/admin/AdminPhotosClient';

export const dynamic = 'force-dynamic';

export default async function AdminPhotosPage() {
  await requireAdminPage();

  const [folders, photos] = await Promise.all([
    prisma.folder.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, isLocked: true, coverPhotoUrl: true },
    }),
    prisma.photo.findMany({
      orderBy: [{ folderId: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { folder: { select: { id: true, name: true, isLocked: true } } },
    }),
  ]);

  return <AdminPhotosClient initialFolders={folders} initialPhotos={photos} />;
}
