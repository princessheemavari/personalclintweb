import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { photoCreateSchema } from '@/lib/validation';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const url = new URL(req.url);
  const folderId = url.searchParams.get('folderId');

  const [photos, folders] = await Promise.all([
    prisma.photo.findMany({
      where: folderId && folderId !== 'all' ? { folderId } : undefined,
      orderBy: [{ folderId: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        folder: { select: { id: true, name: true, isLocked: true } },
      },
    }),
    prisma.folder.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, isLocked: true, coverPhotoUrl: true },
    }),
  ]);

  return NextResponse.json({ photos, folders });
}

export async function POST(req: Request) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = photoCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid photo data.' },
      { status: 400 }
    );
  }

  const folder = await prisma.folder.findUnique({ where: { id: parsed.data.folderId } });
  if (!folder) {
    return NextResponse.json({ error: 'Selected folder does not exist.' }, { status: 404 });
  }

  const countInFolder = await prisma.photo.count({
    where: { folderId: parsed.data.folderId },
  });

  const photo = await prisma.photo.create({
    data: {
      folderId: parsed.data.folderId,
      imageUrl: parsed.data.imageUrl,
      storageKey: parsed.data.storageKey ?? null,
      caption: sanitizePlainText(parsed.data.caption, 300),
      sortOrder: countInFolder,
    },
    include: {
      folder: { select: { id: true, name: true, isLocked: true } },
    },
  });

  // Automatically use the first photo as folder cover if folder has none yet
  if (!folder.coverPhotoUrl) {
    await prisma.folder.update({
      where: { id: folder.id },
      data: {
        coverPhotoUrl: photo.imageUrl,
        coverPhotoStorageKey: photo.storageKey,
      },
    });
  }

  revalidatePath('/photos');
  revalidatePath(`/photos/${folder.id}`);

  return NextResponse.json({ photo, message: 'Photo added!' }, { status: 201 });
}
