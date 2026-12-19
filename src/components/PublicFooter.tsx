import { Heart } from 'lucide-react';

export function PublicFooter({ name, city }: { name: string; city: string }) {
  return (
    <footer className="mt-12 border-t border-[var(--line)] bg-white/60 pb-24 pt-8 md:pb-8">
      <div className="mx-auto max-w-5xl px-4 text-center text-sm text-[var(--muted)]">
        <p className="flex flex-wrap items-center justify-center gap-1.5">
          <span>Made with</span>
          <Heart size={14} className="text-[var(--primary)]" fill="currentColor" />
          <span className="font-semibold text-[var(--ink)]">{name}</span>
          <span>·</span>
          <span>{city}</span>
        </p>
        <p className="mt-1 text-xs">
          Friendly personal space for genuine friendship and respectful conversation only.
        </p>
      </div>
    </footer>
  );
}
