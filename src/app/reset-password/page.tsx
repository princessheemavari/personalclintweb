'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';

function ResetPasswordInner() {
  const params = useSearchParams();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Reset token is missing from the link.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'Could not reset password.');
        setBusy(false);
        return;
      }
      setDone(data?.message || 'Password updated!');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mt-6 rounded-2xl border border-pink-200 bg-[var(--surface-2)] p-5 text-center">
        <CheckCircle2 size={28} className="mx-auto text-[var(--primary)]" />
        <p className="mt-2 text-sm font-medium">{done}</p>
        <Link href="/login" className="btn-primary mt-4">
          Sign In Now
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="rp-pass" className="block text-sm font-semibold">
          New password
        </label>
        <input
          id="rp-pass"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          className="field mt-1.5"
        />
      </div>
      <div>
        <label htmlFor="rp-confirm" className="block text-sm font-semibold">
          Confirm new password
        </label>
        <input
          id="rp-confirm"
          type="password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Type new password again"
          className="field mt-1.5"
        />
      </div>
      <button type="submit" disabled={busy || !token} className="btn-primary w-full py-3">
        {busy && <Loader2 size={17} className="animate-spin" />}
        <span>{busy ? 'Updating...' : 'Update Password'}</span>
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <PublicNavbar />
      <main className="mx-auto max-w-md px-4 pt-10">
        <div className="card p-6 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
              <KeyRound size={22} />
            </span>
            <h1 className="mt-3 font-display text-3xl font-semibold">Reset Password</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">Choose a new strong password.</p>
          </div>
          <Suspense fallback={<p className="mt-6 text-center text-sm text-[var(--muted)]">Loading...</p>}>
            <ResetPasswordInner />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
