import { requireAdminPage } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { AdminVisitorsClient } from '@/components/admin/AdminVisitorsClient';

export const dynamic = 'force-dynamic';

export default async function AdminVisitorsPage() {
  await requireAdminPage();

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

  return (
    <AdminVisitorsClient
      initialVisitors={visitors.map((v) => ({
        id: v.id,
        name: v.name,
        email: v.email,
        isBlocked: v.isBlocked,
        isApprovedForLocked: v.isApprovedForLocked,
        emailVerified: !!v.emailVerified,
        createdAt: v.createdAt.toISOString(),
        messageCount: v.conversation?._count.messages ?? 0,
        lastMessageAt: v.conversation?.messages[0]?.createdAt.toISOString() ?? null,
        lastMessageText: v.conversation?.messages[0]?.text ?? null,
      }))}
    />
  );
}
