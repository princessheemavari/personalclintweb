import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { assertSameOrigin } from '@/lib/security';

export async function POST(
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

  await prisma.folder.update({
    where: { id: photo.folderId },
    data: {
      coverPhotoUrl: photo.imageUrl,
      coverPhotoStorageKey: photo.storageKey,
    },
  });

  revalidatePath('/photos');
  revalidatePath(`/photos/${photo.folderId}`);

  return NextResponse.json({ ok: true, message: 'Set as folder cover photo!' });
}
