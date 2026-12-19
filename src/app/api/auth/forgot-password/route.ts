import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAppBaseUrl, sendEmail } from '@/lib/email';
import {
  assertSameOrigin,
  checkRateLimit,
  escapeHtml,
  generateSecureToken,
  getClientIp,
} from '@/lib/security';
import { forgotPasswordSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  const limit = await checkRateLimit({
    key: `forgot:${ip}`,
    limit: 5,
    windowSeconds: 15 * 60,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait 15 minutes and try again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please enter a valid email address.' },
      { status: 400 }
    );
  }

  const genericMessage =
    'If an account exists for that email, a password reset link has been sent.';

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    // Generic message prevents attackers from discovering registered emails
    return NextResponse.json({ ok: true, message: genericMessage });
  }

  // Delete older unused tokens for this user
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

  const { raw, hash } = generateSecureToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    },
  });

  const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(raw)}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your password — Ashini Personal Website',
    text: `Hi ${user.name},\n\nClick this link to reset your password (expires in 1 hour):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `<p>Hi ${escapeHtml(user.name)},</p><p>Click the button below to reset your password. This link expires in 1 hour.</p><p><a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#c2187a;color:#fff;border-radius:999px;text-decoration:none;font-weight:bold;">Reset Password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });

  return NextResponse.json({ ok: true, message: genericMessage });
}
