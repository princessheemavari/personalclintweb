import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { assertSameOrigin } from '@/lib/security';
import { visitorUpdateSchema } from '@/lib/validation';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const visitor = await prisma.user.findUnique({ where: { id } });
  if (!visitor || visitor.role === 'ADMIN') {
    return NextResponse.json({ error: 'Visitor account not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = visitorUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid update data.' }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      isBlocked: parsed.data.isBlocked ?? visitor.isBlocked,
      isApprovedForLocked:
        parsed.data.isApprovedForLocked ?? visitor.isApprovedForLocked,
      // If blocking, bump tokenVersion to log them out immediately
      ...(parsed.data.isBlocked === true ? { tokenVersion: { increment: 1 } } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      isBlocked: true,
      isApprovedForLocked: true,
    },
  });

  return NextResponse.json({
    visitor: updated,
    message: 'Visitor updated.',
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
  const visitor = await prisma.user.findUnique({ where: { id } });
  if (!visitor || visitor.role === 'ADMIN') {
    return NextResponse.json({ error: 'Visitor account not found.' }, { status: 404 });
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true, message: 'Visitor account deleted.' });
}
