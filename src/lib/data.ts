import { prisma } from '@/lib/prisma';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '@/lib/constants';
import { LockedFolderAccess } from '@prisma/client';

export async function getPublicProfile() {
  try {
    const row = await prisma.profile.findUnique({ where: { id: 'main' } });
    if (!row) return DEFAULT_PROFILE;
    return {
      id: row.id,
      name: row.name,
      tagline: row.tagline,
      bio: row.bio,
      city: row.city,
      college: row.college,
      languages: row.languages,
      interests: row.interests,
      email: row.email,
      facebook: row.facebook,
      instagram: row.instagram,
      mainPhotoUrl: row.mainPhotoUrl,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function getSiteSettings() {
  try {
    const row = await prisma.siteSettings.findUnique({ where: { id: 'main' } });
    if (!row) return DEFAULT_SETTINGS;
    return {
      id: row.id,
      siteTitle: row.siteTitle,
      chatEnabled: row.chatEnabled,
      registrationEnabled: row.registrationEnabled,
      lockedFolderAccess: row.lockedFolderAccess,
      chatRulesText: row.chatRulesText,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function canUserViewLockedFolder(
  user: { role: 'ADMIN' | 'VISITOR'; isBlocked: boolean; isApprovedForLocked: boolean } | null,
  lockedFolderAccess: LockedFolderAccess | 'ADMIN_ONLY' | 'APPROVED_VISITORS'
): boolean {
  if (!user || user.isBlocked) return false;
  if (user.role === 'ADMIN') return true;
  if (lockedFolderAccess === 'APPROVED_VISITORS' && user.isApprovedForLocked) {
    return true;
  }
  return false;
}
