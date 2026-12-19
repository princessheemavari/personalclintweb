import Link from 'next/link';
import {
  Camera,
  FolderOpen,
  Inbox,
  MessageSquare,
  Settings,
  UserPen,
  Users,
} from 'lucide-react';
import { requireAdminPage } from '@/lib/auth-guards';
import { prisma } from '@/lib/prisma';
import { isCloudinaryConfigured } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  await requireAdminPage();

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

  const cloudinaryReady = isCloudinaryConfigured();

  const stats = [
    { label: 'Total Visitors', value: totalVisitors, icon: Users, href: '/admin/visitors' },
    { label: 'Total Messages', value: totalMessages, icon: MessageSquare, href: '/admin/messages' },
    {
      label: 'Unread Messages',
      value: unreadMessages,
      icon: Inbox,
      href: '/admin/messages',
      highlight: unreadMessages > 0,
    },
    { label: 'Total Photos', value: totalPhotos, icon: Camera, href: '/admin/photos' },
    { label: 'Total Folders', value: totalFolders, icon: FolderOpen, href: '/admin/folders' },
  ];

  const actions = [
    {
      href: '/admin/messages',
      title: 'Open Inbox',
      desc: 'Read private messages and reply as Ashini.',
      icon: Inbox,
    },
    {
      href: '/admin/photos',
      title: 'Upload Photos',
      desc: 'Upload photos from your phone or computer.',
      icon: Camera,
    },
    {
      href: '/admin/folders',
      title: 'Manage Folders',
      desc: 'Add, rename, reorder, or lock folders.',
      icon: FolderOpen,
    },
    {
      href: '/admin/profile',
      title: 'Edit Profile / Bio',
      desc: 'Update your tagline, bio, city, links & photo.',
      icon: UserPen,
    },
    {
      href: '/admin/visitors',
      title: 'Manage Visitors',
      desc: 'Block/unblock or approve locked folder access.',
      icon: Users,
    },
    {
      href: '/admin/settings',
      title: 'Website Settings',
      desc: 'Chat ON/OFF, registration, rules & password.',
      icon: Settings,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-semibold sm:text-4xl">
          Welcome back, Ashini
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Manage your entire website, private messages, folders, photos, and settings from here.
        </p>
      </div>

      {!cloudinaryReady && (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>Setup reminder:</strong> Cloudinary image storage keys are not set yet in{' '}
          <code className="rounded bg-amber-100 px-1">.env.local</code>. Add them before uploading photos.
        </div>
      )}

      {/* Stat cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={`card p-4 transition hover:-translate-y-0.5 hover:shadow-md ${
                stat.highlight
                  ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--violet)] text-white'
                  : ''
              }`}
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  stat.highlight
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--surface-2)] text-[var(--primary)]'
                }`}
              >
                <Icon size={20} />
              </span>
              <p className="mt-3 font-display text-3xl font-semibold leading-none">
                {stat.value}
              </p>
              <p
                className={`mt-1 text-xs font-semibold ${
                  stat.highlight ? 'text-pink-100' : 'text-[var(--muted)]'
                }`}
              >
                {stat.label}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Quick actions */}
      <h2 className="mt-8 font-display text-2xl font-semibold">Quick Actions</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <Link
              key={a.href}
              href={a.href}
              className="card flex items-start gap-3.5 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-2)] text-[var(--violet)]">
                <Icon size={20} />
              </span>
              <div>
                <h3 className="font-semibold text-[var(--ink)]">{a.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">{a.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
