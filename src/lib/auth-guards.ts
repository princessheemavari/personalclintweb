import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { ADMIN_EMAIL } from '@/lib/constants';

export type VerifiedUser = {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'VISITOR';
  isBlocked: boolean;
  isApprovedForLocked: boolean;
  emailVerified: Date | null;
  tokenVersion: number;
};

/**
 * Loads the currently authenticated user directly from PostgreSQL and verifies
 * that their tokenVersion still matches and they haven't been deleted or blocked.
 */
export async function getCurrentDbUser(): Promise<VerifiedUser | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBlocked: true,
      isApprovedForLocked: true,
      emailVerified: true,
      tokenVersion: true,
    },
  });

  if (!user) return null;
  if (user.tokenVersion !== session.user.tokenVersion) return null;

  // Extra safeguard: ONLY ADMIN_EMAIL can ever hold ADMIN role
  const effectiveRole: 'ADMIN' | 'VISITOR' =
    user.role === 'ADMIN' && user.email.toLowerCase() === ADMIN_EMAIL ? 'ADMIN' : 'VISITOR';

  return {
    ...user,
    role: effectiveRole,
  };
}

/**
 * Server-side guard for /admin pages. Redirects unauthorized visitors to /admin/login.
 */
export async function requireAdminPage(): Promise<VerifiedUser> {
  const user = await getCurrentDbUser();
  if (!user || user.role !== 'ADMIN' || user.isBlocked) {
    redirect('/admin/login');
  }
  return user;
}

/**
 * Server-side guard for /api/admin/* route handlers.
 */
export async function requireAdminApi(): Promise<
  { user: VerifiedUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const user = await getCurrentDbUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Please sign in as admin.' }, { status: 401 }),
    };
  }
  if (user.role !== 'ADMIN' || user.isBlocked) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Admin access required.' }, { status: 403 }),
    };
  }
  return { user, errorResponse: null };
}

/**
 * Server-side guard for authenticated visitor APIs (like /api/chat).
 */
export async function requireUserApi(): Promise<
  { user: VerifiedUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const user = await getCurrentDbUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Please sign in first.' }, { status: 401 }),
    };
  }
  if (user.isBlocked) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Your account has been blocked by Ashini.' },
        { status: 403 }
      ),
    };
  }
  return { user, errorResponse: null };
}
