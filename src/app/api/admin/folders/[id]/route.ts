import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { deleteImageFromCloudinary } from '@/lib/cloudinary';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { folderUpdateSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.folder.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Folder not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = folderUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid folder update.' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const nextCoverKey =
    data.coverPhotoStorageKey === undefined
      ? existing.coverPhotoStorageKey
      : data.coverPhotoStorageKey;

  if (existing.coverPhotoStorageKey && existing.coverPhotoStorageKey !== nextCoverKey) {
    const [photoUses, profileUses, otherFolderUses] = await Promise.all([
      prisma.photo.count({ where: { storageKey: existing.coverPhotoStorageKey } }),
      prisma.profile.count({ where: { mainPhotoStorageKey: existing.coverPhotoStorageKey } }),
      prisma.folder.count({
        where: { coverPhotoStorageKey: existing.coverPhotoStorageKey, id: { not: id } },
      }),
    ]);
    if (photoUses === 0 && profileUses === 0 && otherFolderUses === 0) {
      await deleteImageFromCloudinary(existing.coverPhotoStorageKey);
    }
  }

  const updated = await prisma.folder.update({
    where: { id },
    data: {
      name: data.name !== undefined ? sanitizePlainText(data.name, 80) : existing.name,
      description:
        data.description !== undefined
          ? sanitizePlainText(data.description, 300)
          : existing.description,
      gradient: data.gradient ?? existing.gradient,
      isLocked: data.isLocked ?? existing.isLocked,
      sortOrder: data.sortOrder ?? existing.sortOrder,
      coverPhotoUrl:
        data.coverPhotoUrl === undefined ? existing.coverPhotoUrl : data.coverPhotoUrl,
      coverPhotoStorageKey: nextCoverKey,
    },
    include: { _count: { select: { photos: true } } },
  });

  revalidatePath('/');
  revalidatePath('/photos');
  revalidatePath(`/photos/${id}`);

  return NextResponse.json({
    folder: { ...updated, photoCount: updated._count.photos },
    message: 'Folder updated!',
  });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const url = new URL(req.url);
  const mode = url.searchParams.get('mode') || 'delete_photos';
  const targetFolderId = url.searchParams.get('targetFolderId');

  const folder = await prisma.folder.findUnique({
    where: { id },
    include: { photos: true },
  });
  if (!folder) {
    return NextResponse.json({ error: 'Folder not found.' }, { status: 404 });
  }

  if (mode === 'move' && folder.photos.length > 0) {
    if (!targetFolderId || targetFolderId === id) {
      return NextResponse.json(
        { error: 'Please choose a different folder to move the photos into.' },
        { status: 400 }
      );
    }
    const targetFolder = await prisma.folder.findUnique({ where: { id: targetFolderId } });
    if (!targetFolder) {
      return NextResponse.json({ error: 'Destination folder not found.' }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.photo.updateMany({
        where: { folderId: id },
        data: { folderId: targetFolderId },
      }),
      prisma.folder.delete({ where: { id } }),
    ]);

    // Delete only the folder's own cover photo if not referenced elsewhere
    if (folder.coverPhotoStorageKey) {
      const [photoUses, profileUses, otherFolderUses] = await Promise.all([
        prisma.photo.count({ where: { storageKey: folder.coverPhotoStorageKey } }),
        prisma.profile.count({ where: { mainPhotoStorageKey: folder.coverPhotoStorageKey } }),
        prisma.folder.count({ where: { coverPhotoStorageKey: folder.coverPhotoStorageKey } }),
      ]);
      if (photoUses === 0 && profileUses === 0 && otherFolderUses === 0) {
        await deleteImageFromCloudinary(folder.coverPhotoStorageKey);
      }
    }
  } else {
    // Delete folder AND all photos inside from DB + Cloudinary
    const keysToDelete = new Set<string>();
    if (folder.coverPhotoStorageKey) keysToDelete.add(folder.coverPhotoStorageKey);
    for (const p of folder.photos) {
      if (p.storageKey) keysToDelete.add(p.storageKey);
    }

    await prisma.folder.delete({ where: { id } });

    // Clean up any Cloudinary images no longer referenced anywhere
    for (const key of keysToDelete) {
      const [photoUses, profileUses, folderUses] = await Promise.all([
        prisma.photo.count({ where: { storageKey: key } }),
        prisma.profile.count({ where: { mainPhotoStorageKey: key } }),
        prisma.folder.count({ where: { coverPhotoStorageKey: key } }),
      ]);
      if (photoUses === 0 && profileUses === 0 && folderUses === 0) {
        await deleteImageFromCloudinary(key);
      }
    }
  }

  revalidatePath('/');
  revalidatePath('/photos');

  return NextResponse.json({ ok: true, message: 'Folder deleted.' });
}
