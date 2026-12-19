import Link from 'next/link';
import { Lock, UserPlus } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { RegisterForm } from '@/components/RegisterForm';
import { getPublicProfile, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const [profile, settings] = await Promise.all([getPublicProfile(), getSiteSettings()]);

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <PublicNavbar brandName={profile.name} />

      <main className="mx-auto max-w-md px-4 pt-10">
        <div className="card p-6 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
              {settings.registrationEnabled ? <UserPlus size={22} /> : <Lock size={22} />}
            </span>
            <h1 className="mt-3 font-display text-3xl font-semibold">
              {settings.registrationEnabled ? 'Create Account' : 'Registration Closed'}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {settings.registrationEnabled
                ? 'Register to chat privately and respectfully with Ashini.'
                : 'New visitor registrations are currently paused by Ashini.'}
            </p>
          </div>

          {settings.registrationEnabled ? (
            <RegisterForm />
          ) : (
            <div className="mt-6 text-center">
              <Link href="/" className="btn-primary">
                Back to Home
              </Link>
            </div>
          )}

          <p className="mt-5 text-center text-sm text-[var(--muted)]">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-[var(--primary)] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
