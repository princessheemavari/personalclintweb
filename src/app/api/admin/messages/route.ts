import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const conversations = await prisma.conversation.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      visitor: {
        select: {
          id: true,
          name: true,
          email: true,
          isBlocked: true,
          isApprovedForLocked: true,
        },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { sender: { select: { role: true } } },
      },
    },
  });

  // Count unread visitor messages per conversation
  const unreadGroups = await prisma.message.groupBy({
    by: ['conversationId'],
    where: {
      isRead: false,
      sender: { role: 'VISITOR' },
    },
    _count: { id: true },
  });

  const unreadMap = new Map(unreadGroups.map((g) => [g.conversationId, g._count.id]));

  return NextResponse.json({
    conversations: conversations.map((c) => {
      const last = c.messages[0] ?? null;
      return {
        id: c.id,
        visitor: c.visitor,
        unreadCount: unreadMap.get(c.id) ?? 0,
        lastMessage: last
          ? {
              text: last.text,
              fromAdmin: last.sender.role === 'ADMIN',
              createdAt: last.createdAt,
            }
          : null,
        updatedAt: c.updatedAt,
      };
    }),
  });
}
