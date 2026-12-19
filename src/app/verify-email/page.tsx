'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification link is missing or incomplete.');
      return;
    }

    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setStatus('error');
          setMessage(data?.error || 'Could not verify email.');
          return;
        }
        setStatus('ok');
        setMessage(data?.message || 'Email verified successfully!');
      })
      .catch(() => {
        setStatus('error');
        setMessage('Network error while verifying email.');
      });
  }, [token]);

  return (
    <div className="mt-4 text-center">
      {status === 'loading' && (
        <Loader2 size={34} className="mx-auto animate-spin text-[var(--primary)]" />
      )}
      {status === 'ok' && <CheckCircle2 size={36} className="mx-auto text-emerald-600" />}
      {status === 'error' && <AlertCircle size={36} className="mx-auto text-red-600" />}
      <p className="mt-3 text-sm font-medium text-[var(--ink)]">{message}</p>
      <div className="mt-5">
        <Link href="/login?next=/chat" className="btn-primary">
          Go to Login
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <PublicNavbar />
      <main className="mx-auto max-w-md px-4 pt-12">
        <div className="card p-6 sm:p-8">
          <h1 className="text-center font-display text-3xl font-semibold">Email Verification</h1>
          <Suspense fallback={<p className="mt-4 text-center text-sm">Loading...</p>}>
            <VerifyEmailInner />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
