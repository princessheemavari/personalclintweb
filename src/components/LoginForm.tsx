'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Loader2, LogIn, Lock } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

export function LoginForm({ mode = 'visitor' }: { mode?: 'visitor' | 'admin' }) {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');

    const rawNext = params.get('next');
    const safeNext =
      rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')
        ? rawNext
        : mode === 'admin'
        ? '/admin'
        : '/chat';

    try {
      const res = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        expectedRole: mode === 'admin' ? 'ADMIN' : '',
        redirect: false,
      });

      if (res?.error) {
        const customCode = res.code && res.code !== 'credentials' ? res.code : null;
        const msg =
          customCode ||
          (mode === 'admin'
            ? 'Invalid admin email or password.'
            : 'Wrong email or password. Please try again.');
        setError(msg);
        toast(msg, 'error');
        setBusy(false);
        return;
      }

      toast(mode === 'admin' ? 'Welcome back, Ashini!' : 'Signed in successfully!');
      router.push(safeNext);
      router.refresh();
    } catch {
      setError('Could not sign in right now. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div>
        <label htmlFor={`${mode}-email`} className="block text-sm font-semibold">
          Email address
        </label>
        <input
          id={`${mode}-email`}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={mode === 'admin' ? 'princessheemavari@gmail.com' : 'you@example.com'}
          className="field mt-1.5"
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor={`${mode}-password`} className="block text-sm font-semibold">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id={`${mode}-password`}
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          className="field mt-1.5"
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className={`w-full py-3 ${mode === 'admin' ? 'btn-violet' : 'btn-primary'}`}
      >
        {busy ? (
          <Loader2 size={17} className="animate-spin" />
        ) : mode === 'admin' ? (
          <Lock size={17} />
        ) : (
          <LogIn size={17} />
        )}
        <span>{busy ? 'Signing in...' : mode === 'admin' ? 'Sign In to Admin' : 'Sign In'}</span>
      </button>
    </form>
  );
}
