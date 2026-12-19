import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { assertSameOrigin } from '@/lib/security';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ messageId: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { messageId } = await context.params;
  await prisma.message.delete({ where: { id: messageId } }).catch(() => null);
  return NextResponse.json({ ok: true, message: 'Message deleted.' });
}
