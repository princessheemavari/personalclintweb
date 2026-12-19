'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Camera, ChevronLeft, ChevronRight, Lock, X } from 'lucide-react';

type GalleryPhoto = {
  id: string;
  imageUrl: string | null;
  caption: string;
  isRestricted: boolean;
};

export function PhotoGalleryClient({
  photos,
  folderName,
  gradient,
  restricted,
}: {
  photos: GalleryPhoto[];
  folderName: string;
  gradient: string;
  restricted: boolean;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (photos.length === 0) {
    return (
      <div className="card mt-6 flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]">
          <Camera size={30} />
        </span>
        <h2 className="mt-4 font-display text-xl font-semibold">Photos coming soon</h2>
        <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
          No photos have been added to {folderName} yet. Ashini will upload them soon!
        </p>
      </div>
    );
  }

  const activePhoto = selectedIndex !== null ? photos[selectedIndex] : null;

  return (
    <>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, index) => (
          <article key={photo.id} className="card overflow-hidden">
            {restricted || !photo.imageUrl ? (
              <div
                className={`relative flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br text-white ${gradient}`}
              >
                <div className="absolute inset-0 bg-white/15 backdrop-blur-xl" />
                <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ink)]/30 backdrop-blur">
                    <Lock size={26} />
                  </span>
                  <p className="text-sm font-semibold">Locked Photo</p>
                  <p className="text-xs text-white/80">Approval required to view</p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSelectedIndex(index)}
                className="group relative block aspect-[4/5] w-full overflow-hidden bg-[var(--surface-2)] text-left"
              >
                <Image
                  src={photo.imageUrl}
                  alt={photo.caption || folderName}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-300 group-hover:scale-105"
                />
              </button>
            )}
            {!restricted && (
              <div className="p-3.5">
                <p className="text-sm font-medium text-[var(--ink)] [overflow-wrap:anywhere]">
                  {photo.caption || folderName}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Lightbox modal */}
      {activePhoto && activePhoto.imageUrl && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink)]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedIndex(null)}
        >
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label="Close preview"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
          >
            <X size={22} />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIndex((selectedIndex - 1 + photos.length) % photos.length);
                }}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:left-6"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIndex((selectedIndex + 1) % photos.length);
                }}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:right-6"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <div
            className="relative max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-[68vh] w-full bg-[#1f0a19]">
              <Image
                src={activePhoto.imageUrl}
                alt={activePhoto.caption || folderName}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <p className="text-sm font-medium text-[var(--ink)] [overflow-wrap:anywhere]">
                {activePhoto.caption || folderName}
              </p>
              <span className="shrink-0 text-xs font-semibold text-[var(--muted)]">
                {selectedIndex + 1} / {photos.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
