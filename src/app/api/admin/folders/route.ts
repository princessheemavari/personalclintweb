import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { FOLDER_GRADIENTS } from '@/lib/constants';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { folderCreateSchema } from '@/lib/validation';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const folders = await prisma.folder.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: { _count: { select: { photos: true } } },
  });

  return NextResponse.json({
    folders: folders.map((f) => ({
      ...f,
      photoCount: f._count.photos,
    })),
  });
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

  const parsed = folderCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid folder data.' },
      { status: 400 }
    );
  }

  const count = await prisma.folder.count();
  const data = parsed.data;
  const gradient =
    data.gradient || FOLDER_GRADIENTS[count % FOLDER_GRADIENTS.length].value;

  const folder = await prisma.folder.create({
    data: {
      name: sanitizePlainText(data.name, 80),
      description: sanitizePlainText(data.description, 300),
      gradient,
      isLocked: data.isLocked,
      sortOrder: data.sortOrder ?? count,
      coverPhotoUrl: data.coverPhotoUrl ?? null,
      coverPhotoStorageKey: data.coverPhotoStorageKey ?? null,
    },
    include: { _count: { select: { photos: true } } },
  });

  revalidatePath('/');
  revalidatePath('/photos');

  return NextResponse.json(
    { folder: { ...folder, photoCount: folder._count.photos }, message: 'Folder created!' },
    { status: 201 }
  );
}
