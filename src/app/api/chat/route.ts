import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUserApi } from '@/lib/auth-guards';
import { getSiteSettings } from '@/lib/data';
import { assertSameOrigin, checkRateLimit, sanitizePlainText } from '@/lib/security';
import { messageSchema } from '@/lib/validation';

/**
 * Private 1-to-1 chat API for the currently logged-in visitor ONLY.
 * Visitors can NEVER query or access another visitor's conversation.
 */
export async function GET() {
  const { user, errorResponse } = await requireUserApi();
  if (errorResponse) return errorResponse;

  const settings = await getSiteSettings();

  if (user.role === 'ADMIN') {
    return NextResponse.json({
      isAdmin: true,
      chatEnabled: settings.chatEnabled,
      messages: [],
      message: 'Please use Admin Inbox to view and reply to visitor messages.',
    });
  }

  let conversation = await prisma.conversation.findUnique({
    where: { visitorId: user.id },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          sender: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  // Mark messages sent by Ashini as read when the visitor views their chat
  if (conversation) {
    const unreadFromAdmin = conversation.messages.filter(
      (m) => m.sender.role === 'ADMIN' && !m.isRead
    );
    if (unreadFromAdmin.length > 0) {
      await prisma.message.updateMany({
        where: {
          id: { in: unreadFromAdmin.map((m) => m.id) },
        },
        data: { isRead: true },
      });
      conversation = {
        ...conversation,
        messages: conversation.messages.map((m) =>
          m.sender.role === 'ADMIN' ? { ...m, isRead: true } : m
        ),
      };
    }
  }

  return NextResponse.json({
    chatEnabled: settings.chatEnabled,
    conversationId: conversation?.id ?? null,
    messages: (conversation?.messages ?? []).map((m) => ({
      id: m.id,
      text: m.text,
      isRead: m.isRead,
      fromAdmin: m.sender.role === 'ADMIN',
      senderName: m.sender.role === 'ADMIN' ? 'Ashini' : m.sender.name,
      createdAt: m.createdAt,
    })),
  });
}

export async function POST(req: Request) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { user, errorResponse } = await requireUserApi();
  if (errorResponse) return errorResponse;

  if (user.role === 'ADMIN') {
    return NextResponse.json(
      { error: 'Please reply to visitors from the Admin Messages page.' },
      { status: 400 }
    );
  }

  const settings = await getSiteSettings();
  if (!settings.chatEnabled) {
    return NextResponse.json({ error: 'Chat is closed right now.' }, { status: 403 });
  }

  // Rate limit: max 20 messages per minute per visitor
  const limit = await checkRateLimit({
    key: `chat:${user.id}`,
    limit: 20,
    windowSeconds: 60,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'You are sending messages too quickly. Please wait a moment.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please type a message.' },
      { status: 400 }
    );
  }

  const cleanText = sanitizePlainText(parsed.data.text, 1500);
  if (!cleanText) {
    return NextResponse.json({ error: 'Please type a message.' }, { status: 400 });
  }

  // Upsert the visitor's ONE private conversation
  const conversation = await prisma.conversation.upsert({
    where: { visitorId: user.id },
    update: { updatedAt: new Date() },
    create: { visitorId: user.id },
  });

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: user.id,
      text: cleanText,
      isRead: false,
    },
  });

  return NextResponse.json(
    {
      message: {
        id: message.id,
        text: message.text,
        isRead: message.isRead,
        fromAdmin: false,
        senderName: user.name,
        createdAt: message.createdAt,
      },
    },
    { status: 201 }
  );
}
