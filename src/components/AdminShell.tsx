'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  Camera,
  ExternalLink,
  FolderOpen,
  Heart,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserPen,
  Users,
  X,
} from 'lucide-react';

export function AdminShell({
  adminName,
  unreadCount,
  children,
}: {
  adminName: string;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    {
      href: '/admin/messages',
      label: 'Messages',
      icon: Inbox,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { href: '/admin/profile', label: 'Profile / Bio', icon: UserPen },
    { href: '/admin/folders', label: 'Folders', icon: FolderOpen },
    { href: '/admin/photos', label: 'Photos', icon: Camera },
    { href: '/admin/visitors', label: 'Visitors', icon: Users },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--line)] px-5 py-5">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--violet)] text-white shadow-sm">
            <Heart size={18} fill="currentColor" />
          </span>
          <div>
            <p className="font-display text-lg font-semibold leading-tight text-[var(--ink)]">
              Admin Panel
            </p>
            <p className="text-xs font-medium text-[var(--muted)]">{adminName}</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin sidebar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-[var(--primary)] to-[var(--violet)] text-white shadow-md shadow-pink-200'
                  : 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon size={18} />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white text-[var(--primary-dark)]' : 'bg-[var(--primary)] text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-[var(--line)] p-3">
        <Link
          href="/"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] hover:bg-pink-100"
        >
          <ExternalLink size={16} /> View Public Site
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/admin/login' })}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-[var(--line)] lg:bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile header */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--line)] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="rounded-xl bg-[var(--surface-2)] p-2 text-[var(--ink)]"
          >
            <Menu size={20} />
          </button>
          <span className="font-display text-lg font-semibold text-[var(--primary)]">
            Admin Panel
          </span>
        </div>
        <Link href="/" className="btn-soft px-3 py-1.5 text-xs">
          <ExternalLink size={13} /> Site
        </Link>
      </div>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[var(--ink)]/50 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="relative h-full w-72 max-w-[85vw] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 rounded-full bg-[var(--surface-2)] p-2 text-[var(--ink)]"
            >
              <X size={18} />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
