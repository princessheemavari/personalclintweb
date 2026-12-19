import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentDbUser } from '@/lib/auth-guards';
import { canUserViewLockedFolder, getSiteSettings } from '@/lib/data';

export async function GET() {
  const [user, settings, folders] = await Promise.all([
    getCurrentDbUser(),
    getSiteSettings(),
    prisma.folder.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { photos: true } } },
    }),
  ]);

  const canViewLocked = canUserViewLockedFolder(user, settings.lockedFolderAccess);

  const safeFolders = folders.map((f) => {
    const restricted = f.isLocked && !canViewLocked;
    return {
      id: f.id,
      name: f.name,
      description: f.description,
      gradient: f.gradient,
      isLocked: f.isLocked,
      isRestricted: restricted,
      coverPhotoUrl: restricted ? null : f.coverPhotoUrl,
      photoCount: f._count.photos,
      sortOrder: f.sortOrder,
    };
  });

  return NextResponse.json({ folders: safeFolders });
}
