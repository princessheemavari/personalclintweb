import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth-guards';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '@/lib/cloudinary';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_UPLOAD_BYTES } from '@/lib/constants';
import { assertSameOrigin, validateImageBuffer } from '@/lib/security';

export async function POST(req: Request) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env.local.',
      },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Could not read uploaded file.' }, { status: 400 });
  }

  const file = formData.get('file');
  const subfolderRaw = formData.get('subfolder');
  const subfolder =
    typeof subfolderRaw === 'string' && ['photos', 'covers', 'profile'].includes(subfolderRaw)
      ? subfolderRaw
      : 'photos';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Please select an image file.' }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: 'Image is too large. Maximum file size is 5 MB.' },
      { status: 400 }
    );
  }

  if (
    file.type &&
    !ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
  ) {
    return NextResponse.json(
      { error: 'Only JPG, PNG, and WEBP image files are allowed.' },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Validate actual magic bytes on server (never trust extension alone)
  const check = validateImageBuffer(buffer);
  if (!check.ok || !check.mimeType) {
    return NextResponse.json({ error: check.error || 'Invalid image file.' }, { status: 400 });
  }

  try {
    const result = await uploadImageToCloudinary(buffer, check.mimeType, subfolder);
    return NextResponse.json({ url: result.url, storageKey: result.storageKey }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500 }
    );
  }
}
