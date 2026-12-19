import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const visitors = await prisma.user.findMany({
    where: { role: 'VISITOR' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      isBlocked: true,
      isApprovedForLocked: true,
      emailVerified: true,
      createdAt: true,
      conversation: {
        select: {
          id: true,
          updatedAt: true,
          _count: { select: { messages: true } },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { text: true, createdAt: true },
          },
        },
      },
    },
  });

  return NextResponse.json({
    visitors: visitors.map((v) => ({
      id: v.id,
      name: v.name,
      email: v.email,
      isBlocked: v.isBlocked,
      isApprovedForLocked: v.isApprovedForLocked,
      emailVerified: !!v.emailVerified,
      createdAt: v.createdAt,
      conversationId: v.conversation?.id ?? null,
      messageCount: v.conversation?._count.messages ?? 0,
      lastMessageAt: v.conversation?.messages[0]?.createdAt ?? null,
      lastMessageText: v.conversation?.messages[0]?.text ?? null,
    })),
  });
}
