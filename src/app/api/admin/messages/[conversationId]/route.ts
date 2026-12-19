import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';
import { assertSameOrigin, sanitizePlainText } from '@/lib/security';
import { messageSchema } from '@/lib/validation';

export async function GET(
  _req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { conversationId } = await context.params;
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      visitor: {
        select: {
          id: true,
          name: true,
          email: true,
          isBlocked: true,
          isApprovedForLocked: true,
          createdAt: true,
        },
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!conversation) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  }

  // Mark visitor messages in this thread as read
  await prisma.message.updateMany({
    where: {
      conversationId,
      isRead: false,
      sender: { role: 'VISITOR' },
    },
    data: { isRead: true },
  });

  return NextResponse.json({
    conversation: {
      id: conversation.id,
      visitor: conversation.visitor,
      messages: conversation.messages.map((m) => ({
        id: m.id,
        text: m.text,
        isRead: m.sender.role === 'VISITOR' ? true : m.isRead,
        fromAdmin: m.sender.role === 'ADMIN',
        senderName: m.sender.role === 'ADMIN' ? 'Ashini (You)' : m.sender.name,
        createdAt: m.createdAt,
      })),
    },
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { user: admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { conversationId } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please type a reply.' },
      { status: 400 }
    );
  }

  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conversation) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  }

  const cleanText = sanitizePlainText(parsed.data.text, 1500);
  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId,
        senderId: admin.id,
        text: cleanText,
        isRead: false,
      },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    }),
  ]);

  return NextResponse.json(
    {
      message: {
        id: message.id,
        text: message.text,
        isRead: message.isRead,
        fromAdmin: true,
        senderName: 'Ashini (You)',
        createdAt: message.createdAt,
      },
    },
    { status: 201 }
  );
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { conversationId } = await context.params;
  await prisma.conversation.delete({ where: { id: conversationId } }).catch(() => null);
  return NextResponse.json({ ok: true, message: 'Conversation deleted.' });
}
