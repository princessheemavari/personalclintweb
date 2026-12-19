'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || 'Could not process request.');
        setBusy(false);
        return;
      }
      setSentMessage(
        data?.message || 'If an account exists for that email, a reset link has been sent.'
      );
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <PublicNavbar />

      <main className="mx-auto max-w-md px-4 pt-10">
        <div className="card p-6 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
              <KeyRound size={22} />
            </span>
            <h1 className="mt-3 font-display text-3xl font-semibold">Forgot Password</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Enter your email address and we&apos;ll send you a link to reset your password.
            </p>
          </div>

          {sentMessage ? (
            <div className="mt-6 rounded-2xl border border-pink-200 bg-[var(--surface-2)] p-5 text-center">
              <CheckCircle2 size={28} className="mx-auto text-[var(--primary)]" />
              <p className="mt-2 text-sm font-medium text-[var(--ink)]">{sentMessage}</p>
              <Link href="/login" className="btn-primary mt-4">
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                  {error}
                </p>
              )}
              <div>
                <label htmlFor="fp-email" className="block text-sm font-semibold">
                  Email address
                </label>
                <input
                  id="fp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="field mt-1.5"
                />
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy && <Loader2 size={17} className="animate-spin" />}
                <span>{busy ? 'Sending link...' : 'Send Reset Link'}</span>
              </button>
              <p className="text-center text-sm text-[var(--muted)]">
                <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline">
                  Back to Login
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
