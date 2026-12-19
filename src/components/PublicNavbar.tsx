'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import {
  Camera,
  Heart,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
} from 'lucide-react';

export function PublicNavbar({ brandName = 'Ashini' }: { brandName?: string }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isLoggedIn = !!session?.user;
  const isAdmin = session?.user?.role === 'ADMIN';

  const shortName = brandName.split(' ')[0] || 'Ashini';

  const links = [
    { href: '/', label: 'Home', icon: Home, active: pathname === '/' },
    {
      href: '/photos',
      label: 'Photos',
      icon: Camera,
      active: pathname.startsWith('/photos'),
    },
    {
      href: '/chat',
      label: 'Chat',
      icon: MessageCircle,
      active: pathname.startsWith('/chat'),
    },
    { href: '/#contact', label: 'Contact', icon: Mail, active: false },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-1.5 font-display text-lg font-semibold text-[var(--primary)]"
          >
            <Heart size={18} fill="currentColor" />
            <span>{shortName}</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  item.active
                    ? 'bg-[var(--surface-2)] font-semibold text-[var(--primary-dark)]'
                    : 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <Link href="/admin" className="btn-violet px-4 py-2 text-xs sm:text-sm">
                <LayoutDashboard size={15} />
                <span className="hidden sm:inline">Admin Panel</span>
                <span className="sm:hidden">Admin</span>
              </Link>
            ) : isLoggedIn ? (
              <>
                <Link href="/chat" className="btn-primary px-4 py-2 text-xs sm:text-sm">
                  <MessageCircle size={15} />
                  <span>My Chat</span>
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: '/' })}
                  className="btn-outline px-3 py-2 text-xs sm:text-sm"
                  title="Log out"
                >
                  <LogOut size={15} />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <Link href="/login" className="btn-primary px-4 py-2 text-xs sm:text-sm">
                <LogIn size={15} />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-white/95 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-5">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-[11px] font-medium ${
                  item.active ? 'text-[var(--primary)] font-bold' : 'text-[var(--muted)]'
                }`}
              >
                <Icon size={19} className={item.active ? 'text-[var(--primary)]' : ''} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {isAdmin ? (
            <Link
              href="/admin"
              className="flex flex-col items-center gap-0.5 px-1 py-2.5 text-[11px] font-medium text-[var(--violet)]"
            >
              <LayoutDashboard size={19} />
              <span>Admin</span>
            </Link>
          ) : isLoggedIn ? (
            <button
              onClick={() => signOut({ callbackUrl: '/' })}
              className="flex flex-col items-center gap-0.5 px-1 py-2.5 text-[11px] font-medium text-[var(--muted)]"
            >
              <LogOut size={19} />
              <span>Logout</span>
            </button>
          ) : (
            <Link
              href="/login"
              className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-[11px] font-medium ${
                pathname === '/login' ? 'text-[var(--primary)] font-bold' : 'text-[var(--muted)]'
              }`}
            >
              <LogIn size={19} />
              <span>Login</span>
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}
