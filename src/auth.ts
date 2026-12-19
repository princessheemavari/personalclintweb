import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { ADMIN_EMAIL } from '@/lib/constants';
import { checkRateLimit } from '@/lib/security';
import { loginSchema } from '@/lib/validation';
import { authConfig } from '@/auth.config';

class AuthMessageError extends CredentialsSignin {
  constructor(message: string) {
    super(message);
    this.code = message;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        expectedRole: { label: 'Role', type: 'text' },
      },
      async authorize(rawCredentials, request) {
        const parsed = loginSchema.safeParse({
          email: rawCredentials?.email,
          password: rawCredentials?.password,
        });
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const password = parsed.data.password;
        const expectedRole =
          typeof rawCredentials?.expectedRole === 'string'
            ? rawCredentials.expectedRole
            : undefined;

        const ip =
          request?.headers?.get('x-forwarded-for')?.split(',')[0]?.trim() ||
          request?.headers?.get('x-real-ip')?.trim() ||
          'unknown';

        // Rate limit: max 10 login attempts per 15 minutes per email+IP
        const limit = await checkRateLimit({
          key: `login:${email}:${ip}`,
          limit: 10,
          windowSeconds: 15 * 60,
        });
        if (!limit.allowed) {
          throw new AuthMessageError(
            'Too many login attempts. Please wait 15 minutes and try again.'
          );
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) return null;

        // Enforce single ADMIN email rule strictly
        const isConfiguredAdmin = user.email.toLowerCase() === ADMIN_EMAIL;
        const effectiveRole = isConfiguredAdmin && user.role === 'ADMIN' ? 'ADMIN' : 'VISITOR';

        if (expectedRole === 'ADMIN' && effectiveRole !== 'ADMIN') {
          return null;
        }

        if (user.isBlocked) {
          throw new AuthMessageError('Your account has been blocked by the administrator.');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: effectiveRole,
          tokenVersion: user.tokenVersion,
        };
      },
    }),
  ],
});
