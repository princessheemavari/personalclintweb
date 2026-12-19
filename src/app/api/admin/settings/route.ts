import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { getSiteSettings } from '@/lib/data';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { settingsUpdateSchema } from '@/lib/validation';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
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

  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid settings.' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updated = await prisma.siteSettings.upsert({
    where: { id: 'main' },
    update: {
      siteTitle: sanitizePlainText(data.siteTitle, 100),
      chatEnabled: data.chatEnabled,
      registrationEnabled: data.registrationEnabled,
      lockedFolderAccess: data.lockedFolderAccess,
      chatRulesText: sanitizePlainText(data.chatRulesText, 2500),
    },
    create: {
      id: 'main',
      siteTitle: sanitizePlainText(data.siteTitle, 100),
      chatEnabled: data.chatEnabled,
      registrationEnabled: data.registrationEnabled,
      lockedFolderAccess: data.lockedFolderAccess,
      chatRulesText: sanitizePlainText(data.chatRulesText, 2500),
    },
  });

  revalidatePath('/');
  revalidatePath('/photos');
  revalidatePath('/chat');

  return NextResponse.json({ settings: updated, message: 'Settings saved successfully.' });
}
