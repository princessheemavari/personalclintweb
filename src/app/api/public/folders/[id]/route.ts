import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentDbUser } from '@/lib/auth-guards';
import { canUserViewLockedFolder, getSiteSettings } from '@/lib/data';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const [user, settings, folder] = await Promise.all([
    getCurrentDbUser(),
    getSiteSettings(),
    prisma.folder.findUnique({
      where: { id },
      include: {
        photos: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    }),
  ]);

  if (!folder) {
    return NextResponse.json({ error: 'Folder not found.' }, { status: 404 });
  }

  const canViewLocked = canUserViewLockedFolder(user, settings.lockedFolderAccess);
  const restricted = folder.isLocked && !canViewLocked;

  return NextResponse.json({
    folder: {
      id: folder.id,
      name: folder.name,
      description: folder.description,
      gradient: folder.gradient,
      isLocked: folder.isLocked,
      isRestricted: restricted,
      coverPhotoUrl: restricted ? null : folder.coverPhotoUrl,
      lockedFolderAccess: settings.lockedFolderAccess,
    },
    photos: restricted
      ? folder.photos.map((p) => ({
          id: p.id,
          imageUrl: null,
          caption: 'Locked photo',
          isRestricted: true,
        }))
      : folder.photos.map((p) => ({
          id: p.id,
          imageUrl: p.imageUrl,
          caption: p.caption,
          isRestricted: false,
          createdAt: p.createdAt,
        })),
  });
}
