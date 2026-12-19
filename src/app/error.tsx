'use client';

import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertCircle size={28} />
      </span>
      <h1 className="mt-4 font-display text-3xl font-semibold">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
        Please try refreshing the page. If this keeps happening, check your database connection in{' '}
        <code className="rounded bg-white px-1">.env.local</code>.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try Again
        </button>
        <Link href="/" className="btn-outline">
          Go Home
        </Link>
      </div>
    </div>
  );
}
