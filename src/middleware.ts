import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/auth.config';

const { auth } = NextAuth(authConfig);

/**
 * First layer of server-side route protection on /admin pages.
 * Every /admin page and /api/admin/* route ALSO re-verifies the user in PostgreSQL.
 */
export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Always allow the admin login page
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  if (pathname.startsWith('/admin')) {
    const user = req.auth?.user;
    if (!user || user.role !== 'ADMIN') {
      const loginUrl = new URL('/admin/login', req.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/admin/:path*'],
};
