import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { ADMIN_EMAIL } from '@/lib/constants';
import { getSiteSettings } from '@/lib/data';
import { sendEmail, getAppBaseUrl } from '@/lib/email';
import {
  assertSameOrigin,
  checkRateLimit,
  escapeHtml,
  generateSecureToken,
  getClientIp,
  sanitizePlainText,
} from '@/lib/security';
import { registerSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  const limit = await checkRateLimit({
    key: `register:${ip}`,
    limit: 6,
    windowSeconds: 60 * 60, // 6 registrations per hour per IP
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many signup attempts. Please try again later.' },
      { status: 429 }
    );
  }

  const settings = await getSiteSettings();
  if (!settings.registrationEnabled) {
    return NextResponse.json(
      { error: 'New registrations are currently closed.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid input.' },
      { status: 400 }
    );
  }

  const name = sanitizePlainText(parsed.data.name, 60);
  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  // Strictly block anyone from registering with the single admin email
  if (email === ADMIN_EMAIL) {
    return NextResponse.json(
      { error: 'This email address cannot be used for visitor registration.' },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Please sign in.' },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Role is ALWAYS hardcoded to VISITOR. Nobody can self-assign ADMIN.
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'VISITOR',
      isBlocked: false,
      isApprovedForLocked: false,
    },
    select: { id: true, name: true, email: true },
  });

  // Create email verification token (24h expiry)
  const { raw, hash } = generateSecureToken();
  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(raw)}`;
  const emailSent = await sendEmail({
    to: user.email,
    subject: 'Verify your email — Ashini Personal Website',
    text: `Hi ${user.name},\n\nWelcome! Please verify your email by opening this link:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: `<p>Hi ${user.name},</p><p>Welcome! Please verify your email by clicking the button below:</p><p><a href="${verifyUrl}" style="display:inline-block;padding:10px 20px;background:#c2187a;color:#fff;border-radius:999px;text-decoration:none;font-weight:bold;">Verify Email</a></p><p>This link expires in 24 hours.</p>`,
    html: `<p>Hi ${escapeHtml(user.name)},</p><p>Welcome! Please verify your email by clicking the button below:</p><p><a href="${verifyUrl}" style="display:inline-block;padding:10px 20px;background:#c2187a;color:#fff;border-radius:999px;text-decoration:none;font-weight:bold;">Verify Email</a></p><p>This link expires in 24 hours.</p>`,
  });

  return NextResponse.json(
    {
      ok: true,
      message: emailSent
        ? 'Account created! Please check your email to verify your address. You can now sign in.'
        : 'Account created! You can now sign in. (Verification link printed in server console until Resend email is configured.)',
    },
    { status: 201 }
  );
}
