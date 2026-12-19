import { AdminShell } from '@/components/AdminShell';
import { requireAdminPage } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Real server-side authentication check against PostgreSQL
  const admin = await requireAdminPage();

  const unreadCount = await prisma.message
    .count({
      where: {
        isRead: false,
        sender: { role: 'VISITOR' },
      },
    })
    .catch(() => 0);

  return (
    <AdminShell adminName={admin.name} unreadCount={unreadCount}>
      {children}
    </AdminShell>
  );
}
