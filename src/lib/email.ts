interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Sends transactional email using Resend HTTP API (free tier: 100 emails/day).
 * If RESEND_API_KEY is not set, prints the message safely to the server console
 * so local development still works without paid setup.
 */
export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || 'Ashini Website <onboarding@resend.dev>';

  if (!apiKey) {
    console.log('\n================ EMAIL PREVIEW (RESEND_API_KEY not set) ================');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(text);
    console.log('========================================================================\n');
    return false;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });

    if (!res.ok) {
      const details = await res.text().catch(() => '');
      console.error('Resend email failed:', res.status, details);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Resend email error:', err);
    return false;
  }
}

export function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}
