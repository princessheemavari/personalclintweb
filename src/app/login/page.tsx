import { Suspense } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { LoginForm } from '@/components/LoginForm';
import { getPublicProfile, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const [profile, settings] = await Promise.all([getPublicProfile(), getSiteSettings()]);

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <PublicNavbar brandName={profile.name} />

      <main className="mx-auto max-w-md px-4 pt-10">
        <div className="card p-6 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
              <Heart size={22} fill="currentColor" />
            </span>
            <h1 className="mt-3 font-display text-3xl font-semibold">Welcome Back</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Sign in to access your private 1-to-1 chat with Ashini.
            </p>
          </div>

          <div className="mt-6">
            <Suspense fallback={<p className="text-center text-sm text-[var(--muted)]">Loading...</p>}>
              <LoginForm mode="visitor" />
            </Suspense>
          </div>

          {settings.registrationEnabled && (
            <p className="mt-5 text-center text-sm text-[var(--muted)]">
              New here?{' '}
              <Link href="/register" className="font-bold text-[var(--primary)] hover:underline">
                Create a free account
              </Link>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
