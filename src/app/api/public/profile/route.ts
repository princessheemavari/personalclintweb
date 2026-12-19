import { NextResponse } from 'next/server';
import { getPublicProfile, getSiteSettings } from '@/lib/data';

export async function GET() {
  const [profile, settings] = await Promise.all([getPublicProfile(), getSiteSettings()]);
  return NextResponse.json({ profile, settings });
}
