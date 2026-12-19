import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminApi } from '@/lib/auth-guards';

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const [totalVisitors, totalMessages, unreadMessages, totalPhotos, totalFolders] =
    await Promise.all([
      prisma.user.count({ where: { role: 'VISITOR' } }),
      prisma.message.count(),
      prisma.message.count({
        where: { isRead: false, sender: { role: 'VISITOR' } },
      }),
      prisma.photo.count(),
      prisma.folder.count(),
    ]);

  return NextResponse.json({
    totalVisitors,
    totalMessages,
    unreadMessages,
    totalPhotos,
    totalFolders,
  });
}
