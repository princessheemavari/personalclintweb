import Link from 'next/link';
import { Heart } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
        <Heart size={28} />
      </span>
      <h1 className="mt-4 font-display text-4xl font-semibold">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">
        Sorry, this page doesn&apos;t exist or may have been moved.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Back to Home
      </Link>
    </div>
  );
}
