import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Lock } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { PhotoGalleryClient } from '@/components/PhotoGalleryClient';
import { prisma } from '@/lib/prisma';
import { getCurrentDbUser } from '@/lib/auth-guards';
import { canUserViewLockedFolder, getPublicProfile, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function FolderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [profile, settings, user, folder] = await Promise.all([
    getPublicProfile(),
    getSiteSettings(),
    getCurrentDbUser(),
    prisma.folder.findUnique({
      where: { id },
      include: {
        photos: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    }),
  ]);

  if (!folder) {
    notFound();
  }

  const canViewLocked = canUserViewLockedFolder(user, settings.lockedFolderAccess);
  const restricted = folder.isLocked && !canViewLocked;

  // SECURITY: When restricted, real imageUrl is NEVER sent to the client!
  const safePhotos = restricted
    ? folder.photos.map((p) => ({
        id: p.id,
        imageUrl: null as string | null,
        caption: 'Locked photo',
        isRestricted: true,
      }))
    : folder.photos.map((p) => ({
        id: p.id,
        imageUrl: p.imageUrl,
        caption: p.caption,
        isRestricted: false,
      }));

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <PublicNavbar brandName={profile.name} />

      <main className="mx-auto max-w-5xl px-4 pt-6">
        <Link
          href="/photos"
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-[var(--ink)] shadow-sm ring-1 ring-[var(--line)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft size={15} /> Back to Folders
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-semibold sm:text-4xl [overflow-wrap:anywhere]">
                {folder.name}
              </h1>
              {folder.isLocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs font-bold text-[var(--violet)]">
                  <Lock size={13} /> Locked Folder
                </span>
              )}
            </div>
            {folder.description && (
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
                {folder.description}
              </p>
            )}
          </div>
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--primary-dark)] shadow-sm ring-1 ring-[var(--line)]">
            {folder.photos.length} {folder.photos.length === 1 ? 'photo' : 'photos'}
          </span>
        </div>

        {restricted && (
          <div className="mt-5 rounded-3xl border-2 border-[var(--line)] bg-gradient-to-br from-white to-[var(--surface-2)] p-6 text-center shadow-sm">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--violet)]/10 text-[var(--violet)]">
              <Lock size={26} />
            </span>
            <h2 className="mt-3 font-display text-xl font-semibold">This folder is locked</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[var(--muted)]">
              {settings.lockedFolderAccess === 'ADMIN_ONLY'
                ? 'Only Ashini can view photos inside this folder right now.'
                : user
                ? 'These photos are private. Ask Ashini in Chat to approve your account for locked folders.'
                : 'These photos are private. Please log in and ask Ashini to approve your account for viewing.'}
            </p>
            {settings.lockedFolderAccess === 'APPROVED_VISITORS' && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {user ? (
                  <Link href="/chat" className="btn-primary">
                    Open Chat to Request Access
                  </Link>
                ) : (
                  <>
                    <Link href="/login" className="btn-primary">
                      Login
                    </Link>
                    <Link href="/register" className="btn-outline">
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <PhotoGalleryClient
          photos={safePhotos}
          folderName={folder.name}
          gradient={folder.gradient}
          restricted={restricted}
        />
      </main>

      <PublicFooter name={profile.name} city={profile.city} />
    </div>
  );
}
