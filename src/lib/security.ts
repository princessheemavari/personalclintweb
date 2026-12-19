import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MAX_UPLOAD_BYTES } from '@/lib/constants';

/**
 * Removes null bytes and non-printable control characters (preserving newlines/tabs).
 * React already escapes HTML when rendering JSX, preventing XSS.
 */
export function sanitizePlainText(input: string, maxLength = 2000): string {
  return input
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Escapes HTML special characters for safe interpolation inside outgoing HTML emails.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates that a URL uses only http/https (or mailto when allowed) to block javascript: URLs.
 */
export function safeHref(value: string | null | undefined, allowMailto = false): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (allowMailto && /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatInstagramUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return safeHref(trimmed);
  }
  const handle = trimmed.replace(/^@/, '').replace(/[^a-zA-Z0-9._]/g, '');
  if (!handle) return null;
  return `https://instagram.com/${handle}`;
}

export function generateSecureToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = hashToken(raw);
  return { raw, hash };
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim().slice(0, 64) || 'unknown';
  }
  return req.headers.get('x-real-ip')?.trim().slice(0, 64) || 'unknown';
}

/**
 * Same-origin CSRF check for state-changing API requests.
 */
export function assertSameOrigin(req: Request): NextResponse | null {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return null;
  }

  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');

  if (!origin) {
    // Allow non-browser requests only when sec-fetch-site is not cross-site
    const fetchSite = req.headers.get('sec-fetch-site');
    if (fetchSite === 'cross-site') {
      return NextResponse.json({ error: 'Cross-site request blocked.' }, { status: 403 });
    }
    return null;
  }

  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host.toLowerCase() !== host.toLowerCase()) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  return null;
}

/**
 * PostgreSQL-backed rate limiter so limits work across serverless instances on Vercel.
 */
export async function checkRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + options.windowSeconds * 1000);

  try {
    const existing = await prisma.rateLimit.findUnique({ where: { key: options.key } });

    if (!existing || existing.resetAt <= now) {
      await prisma.rateLimit.upsert({
        where: { key: options.key },
        update: { count: 1, resetAt: nextReset },
        create: { key: options.key, count: 1, resetAt: nextReset },
      });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (existing.count >= options.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt.getTime() - now.getTime()) / 1000)
      );
      return { allowed: false, retryAfterSeconds };
    }

    await prisma.rateLimit.update({
      where: { key: options.key },
      data: { count: { increment: 1 } },
    });
    return { allowed: true, retryAfterSeconds: 0 };
  } catch (err) {
    console.error('Rate limit check error:', err);
    // Fail open only if DB hiccups unexpectedly on a non-auth route? Better to fail closed on critical paths.
    return { allowed: false, retryAfterSeconds: 10 };
  }
}

/**
 * Validates actual image magic bytes (JPEG, PNG, WEBP) + size <= 5 MB.
 * Never trusts only the file extension or client MIME header!
 */
export function validateImageBuffer(buffer: Buffer): {
  ok: boolean;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  error?: string;
} {
  if (buffer.length === 0) {
    return { ok: false, error: 'Image file is empty.' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'Image is too large. Maximum allowed size is 5 MB.' };
  }

  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ok: true, mimeType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ok: true, mimeType: 'image/png' };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { ok: true, mimeType: 'image/webp' };
  }

  return {
    ok: false,
    error: 'Only JPG, PNG, and WEBP image files are allowed.',
  };
}

export function formatRelativeTime(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateOnly(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
