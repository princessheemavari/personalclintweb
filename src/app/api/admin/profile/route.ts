import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { deleteImageFromCloudinary } from '@/lib/cloudinary';
import { getPublicProfile } from '@/lib/data';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { profileUpdateSchema } from '@/lib/validation';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const profile = await prisma.profile.findUnique({ where: { id: 'main' } });
  return NextResponse.json({ profile: profile ?? (await getPublicProfile()) });
}

export async function PATCH(req: Request) {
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

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile data.' },
      { status: 400 }
    );
  }

  const existing = await prisma.profile.findUnique({ where: { id: 'main' } });
  const data = parsed.data;

  // If main photo was removed or replaced, clean up old Cloudinary image
  const nextPhotoUrl = data.mainPhotoUrl === undefined ? existing?.mainPhotoUrl ?? null : data.mainPhotoUrl;
  const nextStorageKey =
    data.mainPhotoStorageKey === undefined
      ? existing?.mainPhotoStorageKey ?? null
      : data.mainPhotoStorageKey;

  if (
    existing?.mainPhotoStorageKey &&
    existing.mainPhotoStorageKey !== nextStorageKey
  ) {
    // Only delete if not also used in a Photo or Folder cover row
    const [photoUses, folderUses] = await Promise.all([
      prisma.photo.count({ where: { storageKey: existing.mainPhotoStorageKey } }),
      prisma.folder.count({ where: { coverPhotoStorageKey: existing.mainPhotoStorageKey } }),
    ]);
    if (photoUses === 0 && folderUses === 0) {
      await deleteImageFromCloudinary(existing.mainPhotoStorageKey);
    }
  }

  const updated = await prisma.profile.upsert({
    where: { id: 'main' },
    update: {
      name: sanitizePlainText(data.name, 80),
      tagline: sanitizePlainText(data.tagline, 220),
      bio: sanitizePlainText(data.bio, 1500),
      city: sanitizePlainText(data.city, 120),
      college: sanitizePlainText(data.college, 160),
      languages: sanitizePlainText(data.languages, 200),
      interests: sanitizePlainText(data.interests, 400),
      email: data.email.toLowerCase(),
      facebook: data.facebook,
      instagram: sanitizePlainText(data.instagram, 200),
      mainPhotoUrl: nextPhotoUrl,
      mainPhotoStorageKey: nextStorageKey,
    },
    create: {
      id: 'main',
      name: sanitizePlainText(data.name, 80),
      tagline: sanitizePlainText(data.tagline, 220),
      bio: sanitizePlainText(data.bio, 1500),
      city: sanitizePlainText(data.city, 120),
      college: sanitizePlainText(data.college, 160),
      languages: sanitizePlainText(data.languages, 200),
      interests: sanitizePlainText(data.interests, 400),
      email: data.email.toLowerCase(),
      facebook: data.facebook,
      instagram: sanitizePlainText(data.instagram, 200),
      mainPhotoUrl: nextPhotoUrl,
      mainPhotoStorageKey: nextStorageKey,
    },
  });

  revalidatePath('/');
  revalidatePath('/photos');
  revalidatePath('/chat');

  return NextResponse.json({ profile: updated, message: 'Profile saved successfully.' });
}
