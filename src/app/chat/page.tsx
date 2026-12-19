import Link from 'next/link';
import { Ban, LayoutDashboard, Lock, MessageCircle, ShieldCheck } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { ChatClient } from '@/components/ChatClient';
import { getCurrentDbUser } from '@/lib/auth-guards';
import { getPublicProfile, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ChatPage() {
  const [profile, settings, user] = await Promise.all([
    getPublicProfile(),
    getSiteSettings(),
    getCurrentDbUser(),
  ]);

  const rules = settings.chatRulesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <PublicNavbar brandName={profile.name} />

      <main className="mx-auto max-w-4xl px-4 pt-6">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-pink-500 via-[var(--primary)] to-[var(--violet)] px-6 py-6 text-white shadow-lg shadow-pink-200">
          <h1 className="flex items-center gap-2 font-display text-2xl font-semibold sm:text-3xl">
            <MessageCircle size={26} /> Private Chat with Ashini
          </h1>
          <p className="mt-1 text-sm text-pink-50">
            This is a private 1-to-1 chat. Only you and Ashini can see your messages.
          </p>
        </div>

        {/* Rules reminder */}
        <div className="card mt-5 p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[var(--violet)]">
            <ShieldCheck size={17} /> Chat Rules (Please Follow)
          </p>
          <ul className="mt-2 grid gap-1.5 text-xs text-[var(--muted)] sm:grid-cols-2 sm:text-sm">
            {rules.map((r) => (
              <li key={r} className="flex items-start gap-2">
                <Ban size={14} className="mt-1 shrink-0 text-[var(--primary)]" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5">
          {!user ? (
            <div className="card p-8 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
                <Lock size={28} />
              </span>
              <h2 className="mt-4 font-display text-2xl font-semibold">
                Sign in to start chatting
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                To keep every conversation private and safe, please log in or create a free account. Nobody else can see your messages or name.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/login?next=/chat" className="btn-primary px-6 py-3">
                  Login
                </Link>
                {settings.registrationEnabled && (
                  <Link href="/register" className="btn-outline px-6 py-3">
                    Create Free Account
                  </Link>
                )}
              </div>
            </div>
          ) : user.role === 'ADMIN' ? (
            <div className="card p-8 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--violet)]">
                <LayoutDashboard size={28} />
              </span>
              <h2 className="mt-4 font-display text-2xl font-semibold">
                You are signed in as Ashini (Admin)
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                Open your Admin Messages Inbox to view all visitor conversations and reply.
              </p>
              <div className="mt-5">
                <Link href="/admin/messages" className="btn-violet px-6 py-3">
                  Open Admin Inbox
                </Link>
              </div>
            </div>
          ) : user.isBlocked ? (
            <div className="card border border-red-200 bg-red-50 p-8 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
                <Ban size={28} />
              </span>
              <h2 className="mt-4 font-display text-2xl font-semibold text-red-900">
                Chat Access Blocked
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-red-800">
                Your account has been blocked by the administrator for breaking chat rules.
              </p>
            </div>
          ) : !settings.chatEnabled ? (
            <div className="card p-8 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
                <MessageCircle size={28} />
              </span>
              <h2 className="mt-4 font-display text-2xl font-semibold">
                Chat is closed right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
                Ashini has temporarily paused chat. Please check back later or reach out by email.
              </p>
            </div>
          ) : (
            <ChatClient userName={user.name} initialChatEnabled={settings.chatEnabled} />
          )}
        </div>
      </main>

      <PublicFooter name={profile.name} city={profile.city} />
    </div>
  );
}
