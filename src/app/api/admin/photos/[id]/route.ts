import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { deleteImageFromCloudinary } from '@/lib/cloudinary';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { photoUpdateSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.photo.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = photoUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid photo update.' },
      { status: 400 }
    );
  }

  if (parsed.data.folderId) {
    const targetFolder = await prisma.folder.findUnique({
      where: { id: parsed.data.folderId },
    });
    if (!targetFolder) {
      return NextResponse.json({ error: 'Target folder not found.' }, { status: 404 });
    }
  }

  const updated = await prisma.photo.update({
    where: { id },
    data: {
      folderId: parsed.data.folderId ?? existing.folderId,
      caption:
        parsed.data.caption !== undefined
          ? sanitizePlainText(parsed.data.caption, 300)
          : existing.caption,
      sortOrder: parsed.data.sortOrder ?? existing.sortOrder,
    },
    include: {
      folder: { select: { id: true, name: true, isLocked: true } },
    },
  });

  revalidatePath('/photos');
  revalidatePath(`/photos/${existing.folderId}`);
  revalidatePath(`/photos/${updated.folderId}`);

  return NextResponse.json({ photo: updated, message: 'Photo updated!' });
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
  const photo = await prisma.photo.findUnique({ where: { id } });
  if (!photo) {
    return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
  }

  await prisma.photo.delete({ where: { id } });

  // Clear folder cover or profile main photo if it pointed to this exact deleted image
  if (photo.storageKey) {
    await prisma.folder.updateMany({
      where: { coverPhotoStorageKey: photo.storageKey },
      data: { coverPhotoUrl: null, coverPhotoStorageKey: null },
    });
    await prisma.profile.updateMany({
      where: { mainPhotoStorageKey: photo.storageKey },
      data: { mainPhotoUrl: null, mainPhotoStorageKey: null },
    });
    const remainingUses = await prisma.photo.count({
      where: { storageKey: photo.storageKey },
    });
    if (remainingUses === 0) {
      await deleteImageFromCloudinary(photo.storageKey);
    }
  } else {
    await prisma.folder.updateMany({
      where: { coverPhotoUrl: photo.imageUrl },
      data: { coverPhotoUrl: null, coverPhotoStorageKey: null },
    });
    await prisma.profile.updateMany({
      where: { mainPhotoUrl: photo.imageUrl },
      data: { mainPhotoUrl: null, mainPhotoStorageKey: null },
    });
  }

  revalidatePath('/');
  revalidatePath('/photos');
  revalidatePath(`/photos/${photo.folderId}`);

  return NextResponse.json({ ok: true, message: 'Photo deleted from gallery and storage.' });
}
