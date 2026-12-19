import type { NextAuthConfig } from 'next-auth';

/**
 * Edge-safe Auth.js config (no Prisma or bcryptjs imports here so middleware runs on Edge).
 */
export const authConfig: NextAuthConfig = {
  trustHost: true,
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: '/login',
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-authjs.session-token'
          : 'authjs.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role === 'ADMIN' ? 'ADMIN' : 'VISITOR';
        token.tokenVersion = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role === 'ADMIN' ? 'ADMIN' : 'VISITOR';
        session.user.tokenVersion =
          typeof token.tokenVersion === 'number' ? token.tokenVersion : 0;
      }
      return session;
    },
  },
  providers: [],
};
