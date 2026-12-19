'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, UserPlus } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

export function RegisterForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error || 'Could not create account.';
        setError(msg);
        toast(msg, 'error');
        setBusy(false);
        return;
      }

      setSuccessMsg(data?.message || 'Account created! You can now sign in.');
      toast('Account created successfully!');
      setTimeout(() => router.push('/login?next=/chat'), 2000);
    } catch {
      setError('Network error. Please try again.');
      setBusy(false);
    }
  }

  if (successMsg) {
    return (
      <div className="mt-6 rounded-2xl border border-pink-200 bg-[var(--surface-2)] p-5 text-center">
        <CheckCircle2 size={30} className="mx-auto text-[var(--primary)]" />
        <p className="mt-2 text-sm font-semibold text-[var(--ink)]">{successMsg}</p>
        <Link href="/login?next=/chat" className="btn-primary mt-4">
          Go to Login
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
        <label htmlFor="reg-name" className="block text-sm font-semibold">
          Your name
        </label>
        <input
          id="reg-name"
          type="text"
          required
          minLength={2}
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          className="field mt-1.5"
        />
      </div>

      <div>
        <label htmlFor="reg-email" className="block text-sm font-semibold">
          Email address
        </label>
        <input
          id="reg-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="field mt-1.5"
        />
      </div>

      <div>
        <label htmlFor="reg-password" className="block text-sm font-semibold">
          Password
        </label>
        <input
          id="reg-password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          className="field mt-1.5"
        />
      </div>

      <div>
        <label htmlFor="reg-confirm" className="block text-sm font-semibold">
          Confirm password
        </label>
        <input
          id="reg-confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Type password again"
          className="field mt-1.5"
        />
      </div>

      <button type="submit" disabled={busy} className="btn-primary w-full py-3">
        {busy ? <Loader2 size={17} className="animate-spin" /> : <UserPlus size={17} />}
        <span>{busy ? 'Creating account...' : 'Create Free Account'}</span>
      </button>
    </form>
  );
}
