import Link from 'next/link';
import Image from 'next/image';
import { Camera, Lock, FolderOpen } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { prisma } from '@/lib/prisma';
import { getCurrentDbUser } from '@/lib/auth-guards';
import { canUserViewLockedFolder, getPublicProfile, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function PhotosPage() {
  const [profile, settings, user, folders] = await Promise.all([
    getPublicProfile(),
    getSiteSettings(),
    getCurrentDbUser(),
    prisma.folder
      .findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        include: { _count: { select: { photos: true } } },
      })
      .catch(() => []),
  ]);

  const canViewLocked = canUserViewLockedFolder(user, settings.lockedFolderAccess);

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <PublicNavbar brandName={profile.name} />

      <main className="mx-auto max-w-5xl px-4 pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">My Photo Folders</h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              Everyday moments, festive outfits, travel memories, and happy days. Tap any folder to open it.
            </p>
          </div>
          {settings.lockedFolderAccess === 'APPROVED_VISITORS' && !user && (
            <Link href="/login" className="btn-soft text-xs sm:text-sm">
              <Lock size={14} /> Login to request locked access
            </Link>
          )}
        </div>

        {folders.length === 0 ? (
          <div className="card mt-8 flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
              <FolderOpen size={30} />
            </span>
            <h2 className="mt-4 font-display text-xl font-semibold">Photos coming soon</h2>
            <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
              Folders haven&apos;t been added yet. Please check back soon!
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {folders.map((folder) => {
              const restricted = folder.isLocked && !canViewLocked;
              const showCover = !restricted && !!folder.coverPhotoUrl;

              return (
                <Link
                  key={folder.id}
                  href={`/photos/${folder.id}`}
                  className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-gradient-to-br text-white ${folder.gradient}`}
                  >
                    {showCover && folder.coverPhotoUrl ? (
                      <Image
                        src={folder.coverPhotoUrl}
                        alt={folder.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 px-4 text-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 backdrop-blur">
                          {folder.isLocked ? <Lock size={26} /> : <Camera size={26} />}
                        </span>
                        <span className="text-xs font-medium text-white/90">
                          {restricted
                            ? 'Private locked folder'
                            : folder._count.photos === 0
                            ? 'Photos coming soon'
                            : 'Open folder'}
                        </span>
                      </div>
                    )}

                    {folder.isLocked && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--ink)]/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                        <Lock size={12} /> {restricted ? 'Locked' : 'Locked (Unlocked for you)'}
                      </span>
                    )}

                    <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] shadow-sm">
                      {folder._count.photos} {folder._count.photos === 1 ? 'photo' : 'photos'}
                    </span>
                  </div>

                  <div className="p-4">
                    <h2 className="font-display text-xl font-semibold leading-tight [overflow-wrap:anywhere]">
                      {folder.name}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
                      {folder.description || 'Everyday moments and happy memories.'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <PublicFooter name={profile.name} city={profile.city} />
    </div>
  );
}
