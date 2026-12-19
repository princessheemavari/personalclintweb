import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { LoginForm } from '@/components/LoginForm';
import { getCurrentDbUser } from '@/lib/auth-guards';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const user = await getCurrentDbUser();
  if (user && user.role === 'ADMIN' && !user.isBlocked) {
    redirect('/admin');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#fff6fa] via-[#f8ecfa] to-[#ede4ff] px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] shadow-sm ring-1 ring-[var(--line)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft size={14} /> Back to Website
        </Link>

        <div className="card p-6 shadow-xl shadow-purple-100 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--violet)] text-white shadow-md">
              <ShieldCheck size={28} />
            </span>
            <h1 className="mt-4 font-display text-3xl font-semibold">Admin Login</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Private owner dashboard for Ashini only.
            </p>
          </div>

          <div className="mt-6">
            <Suspense fallback={<p className="text-center text-sm text-[var(--muted)]">Loading...</p>}>
              <LoginForm mode="admin" />
            </Suspense>
          </div>

          <p className="mt-5 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-center text-xs text-[var(--muted)]">
            Protected on the server with hashed passwords, secure HttpOnly cookies, and rate limiting.
          </p>
        </div>
      </div>
    </div>
  );
}
