import { requireAdminPage } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { AdminFoldersClient } from '@/components/admin/AdminFoldersClient';

export const dynamic = 'force-dynamic';

export default async function AdminFoldersPage() {
  await requireAdminPage();

  const folders = await prisma.folder.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: { _count: { select: { photos: true } } },
  });

  return (
    <AdminFoldersClient
      initialFolders={folders.map((f) => ({
        id: f.id,
        name: f.name,
        description: f.description,
        coverPhotoUrl: f.coverPhotoUrl,
        coverPhotoStorageKey: f.coverPhotoStorageKey,
        gradient: f.gradient,
        isLocked: f.isLocked,
        sortOrder: f.sortOrder,
        photoCount: f._count.photos,
      }))}
    />
  );
}
