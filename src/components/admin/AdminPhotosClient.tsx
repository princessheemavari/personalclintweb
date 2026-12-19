'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  GripVertical,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
  UserCircle2,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

type FolderOption = {
  id: string;
  name: string;
  isLocked: boolean;
  coverPhotoUrl: string | null;
};

type PhotoItem = {
  id: string;
  folderId: string;
  imageUrl: string;
  storageKey: string | null;
  caption: string;
  sortOrder: number;
  folder: { id: string; name: string; isLocked: boolean };
};

export function AdminPhotosClient({
  initialFolders,
  initialPhotos,
}: {
  initialFolders: FolderOption[];
  initialPhotos: PhotoItem[];
}) {
  const { toast } = useToast();
  const [folders, setFolders] = useState<FolderOption[]>(initialFolders);
  const [photos, setPhotos] = useState<PhotoItem[]>(initialPhotos);

  const [uploadFolderId, setUploadFolderId] = useState(initialFolders[0]?.id ?? '');
  const [defaultCaption, setDefaultCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const [filterFolderId, setFilterFolderId] = useState<string>(initialFolders[0]?.id ?? 'all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editFolderId, setEditFolderId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const visiblePhotos =
    filterFolderId === 'all' ? photos : photos.filter((p) => p.folderId === filterFolderId);

  async function handleMultiUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (!uploadFolderId) {
      toast('Please create/select a folder first.', 'error');
      return;
    }

    setUploading(true);
    let successCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(`Uploading ${i + 1} of ${files.length}...`);

        const fd = new FormData();
        fd.append('file', file);
        fd.append('subfolder', 'photos');
        const upRes = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const upData = await upRes.json().catch(() => null);
        if (!upRes.ok) {
          const fallback =
            upRes.status === 413
              ? 'File is too large for server upload (keep under 4 MB on Vercel free plan).'
              : 'Upload failed';
          toast(`${file.name}: ${upData?.error || fallback}`, 'error');
          continue;
        }

        const createRes = await fetch('/api/admin/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            folderId: uploadFolderId,
            imageUrl: upData.url,
            storageKey: upData.storageKey,
            caption: defaultCaption.trim(),
          }),
        });
        const createData = await createRes.json().catch(() => null);
        if (!createRes.ok) {
          toast(`${file.name}: ${createData?.error || 'Could not save photo'}`, 'error');
          continue;
        }

        setPhotos((prev) => [...prev, createData.photo]);
        setFolders((prev) =>
          prev.map((f) =>
            f.id === uploadFolderId && !f.coverPhotoUrl
              ? { ...f, coverPhotoUrl: upData.url }
              : f
          )
        );
        successCount++;
      }

      if (successCount > 0) {
        toast(`Uploaded ${successCount} ${successCount === 1 ? 'photo' : 'photos'}!`);
        setDefaultCaption('');
        setFilterFolderId(uploadFolderId);
      }
    } finally {
      setUploading(false);
      setUploadProgress('');
      e.target.value = '';
    }
  }

  async function saveEdit(photo: PhotoItem) {
    const res = await fetch(`/api/admin/photos/${photo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caption: editCaption.trim(),
        folderId: editFolderId,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      toast(data?.error || 'Could not update photo.', 'error');
      return;
    }
    setPhotos((prev) => prev.map((p) => (p.id === photo.id ? data.photo : p)));
    setEditingId(null);
    toast('Photo updated!');
  }

  async function deletePhoto(id: string) {
    const res = await fetch(`/api/admin/photos/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      toast(data?.error || 'Could not delete photo.', 'error');
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setConfirmDeleteId(null);
    toast('Photo deleted from gallery and Cloudinary.');
  }

  async function setAsFolderCover(photo: PhotoItem) {
    const res = await fetch(`/api/admin/photos/${photo.id}/set-cover`, { method: 'POST' });
    if (!res.ok) {
      toast('Could not set folder cover.', 'error');
      return;
    }
    setFolders((prev) =>
      prev.map((f) => (f.id === photo.folderId ? { ...f, coverPhotoUrl: photo.imageUrl } : f))
    );
    toast(`Set as cover for "${photo.folder.name}"!`);
  }

  async function setAsMainProfile(photo: PhotoItem) {
    const res = await fetch(`/api/admin/photos/${photo.id}/set-profile`, { method: 'POST' });
    if (!res.ok) {
      toast('Could not update main profile photo.', 'error');
      return;
    }
    toast('Updated your main profile photo on the Home page!');
  }

  async function persistOrder(nextVisible: PhotoItem[]) {
    // Update local state keeping other folders untouched
    const otherPhotos = photos.filter((p) => !nextVisible.some((v) => v.id === p.id));
    setPhotos([...otherPhotos, ...nextVisible.map((p, idx) => ({ ...p, sortOrder: idx }))]);

    const res = await fetch('/api/admin/photos/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: nextVisible.map((p) => p.id) }),
    });
    if (!res.ok) {
      toast('Could not save photo order.', 'error');
    } else {
      toast('Order saved.', 'info');
    }
  }

  async function movePhoto(index: number, direction: -1 | 1) {
    if (filterFolderId === 'all') {
      toast('Select a specific folder above to reorder its photos.', 'info');
      return;
    }
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= visiblePhotos.length) return;
    const copy = [...visiblePhotos];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, item);
    await persistOrder(copy);
  }

  async function handleDrop(targetId: string) {
    if (!draggedId || draggedId === targetId || filterFolderId === 'all') {
      setDraggedId(null);
      return;
    }
    const fromIndex = visiblePhotos.findIndex((p) => p.id === draggedId);
    const toIndex = visiblePhotos.findIndex((p) => p.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;
    const copy = [...visiblePhotos];
    const [item] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, item);
    setDraggedId(null);
    await persistOrder(copy);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-3xl font-semibold">Photos Manager</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Upload one or many photos from your phone or computer (JPG, PNG, WEBP · max 5 MB each).
      </p>

      {/* Upload card */}
      <section className="card mt-6 p-5 sm:p-7">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <ImagePlus size={20} className="text-[var(--primary)]" /> Upload Photos
        </h2>

        {folders.length === 0 ? (
          <p className="mt-3 text-sm text-amber-800">
            Please create a folder in <strong>Folders</strong> first before uploading photos.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold">Choose Folder</label>
              <select
                value={uploadFolderId}
                onChange={(e) => setUploadFolderId(e.target.value)}
                className="field mt-1.5"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} {f.isLocked ? '(Locked)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold">
                Default Caption (optional — you can edit each later)
              </label>
              <input
                value={defaultCaption}
                onChange={(e) => setDefaultCaption(e.target.value)}
                placeholder="e.g. Happy evening in Coimbatore"
                className="field mt-1.5"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[var(--primary)]/40 bg-[var(--surface-2)] px-6 py-8 text-center transition hover:border-[var(--primary)]">
                {uploading ? (
                  <>
                    <Loader2 size={28} className="animate-spin text-[var(--primary)]" />
                    <span className="mt-2 text-sm font-bold text-[var(--primary-dark)]">
                      {uploadProgress || 'Uploading...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--primary)] shadow-sm">
                      <Upload size={22} />
                    </span>
                    <span className="mt-2.5 text-sm font-bold text-[var(--ink)]">
                      Tap here to choose one or many photos
                    </span>
                    <span className="mt-0.5 text-xs text-[var(--muted)]">
                      Supports JPG, PNG, and WEBP · Max 5 MB (keep under 4 MB on Vercel free plan)
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading}
                  onChange={handleMultiUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}
      </section>

      {/* Filter bar */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Filter:
          </span>
          <button
            type="button"
            onClick={() => setFilterFolderId('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              filterFolderId === 'all'
                ? 'bg-[var(--primary)] text-white'
                : 'bg-white text-[var(--ink)] ring-1 ring-[var(--line)]'
            }`}
          >
            All ({photos.length})
          </button>
          {folders.map((f) => {
            const count = photos.filter((p) => p.folderId === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterFolderId(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  filterFolderId === f.id
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-white text-[var(--ink)] ring-1 ring-[var(--line)]'
                }`}
              >
                {f.name} ({count})
              </button>
            );
          })}
        </div>
        {filterFolderId !== 'all' && visiblePhotos.length > 1 && (
          <p className="text-xs text-[var(--muted)]">
            Drag cards or use arrows to reorder photos.
          </p>
        )}
      </div>

      {/* Photos grid */}
      {visiblePhotos.length === 0 ? (
        <div className="card mt-5 px-6 py-14 text-center">
          <Camera size={30} className="mx-auto text-[var(--primary)]" />
          <p className="mt-3 font-display text-xl font-semibold">No photos here yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Upload your photos above to fill this folder.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visiblePhotos.map((photo, index) => {
            const isEditing = editingId === photo.id;
            const isCover =
              folders.find((f) => f.id === photo.folderId)?.coverPhotoUrl === photo.imageUrl;

            return (
              <article
                key={photo.id}
                draggable={filterFolderId !== 'all' && !isEditing}
                onDragStart={() => setDraggedId(photo.id)}
                onDragOver={(e) => {
                  if (filterFolderId !== 'all') e.preventDefault();
                }}
                onDrop={() => handleDrop(photo.id)}
                className={`card overflow-hidden transition ${
                  draggedId === photo.id ? 'opacity-50 ring-2 ring-[var(--primary)]' : ''
                }`}
              >
                <div className="relative aspect-[4/3] w-full bg-[var(--surface-2)]">
                  <Image
                    src={photo.imageUrl}
                    alt={photo.caption || photo.folder.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="object-cover"
                  />
                  {filterFolderId !== 'all' && (
                    <span
                      title="Drag to reorder"
                      className="absolute left-2.5 top-2.5 cursor-grab rounded-full bg-white/90 p-1.5 text-[var(--ink)] shadow-sm"
                    >
                      <GripVertical size={14} />
                    </span>
                  )}
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-[var(--ink)]/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
                    {photo.folder.name}
                  </span>
                  {isCover && (
                    <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[var(--primary-dark)]">
                      <Star size={11} fill="currentColor" /> Folder Cover
                    </span>
                  )}
                </div>

                <div className="space-y-3 p-4">
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <input
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        placeholder="Photo caption"
                        className="field py-2 text-xs"
                      />
                      <select
                        value={editFolderId}
                        onChange={(e) => setEditFolderId(e.target.value)}
                        className="field py-2 text-xs"
                      >
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            Move to: {f.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(photo)}
                          className="btn-primary flex-1 px-3 py-1.5 text-xs"
                        >
                          <Check size={13} /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-[var(--ink)] [overflow-wrap:anywhere]">
                        {photo.caption || <span className="italic text-[var(--muted)]">No caption</span>}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(photo.id);
                            setEditCaption(photo.caption);
                            setEditFolderId(photo.folderId);
                          }}
                          className="btn-soft px-3 py-1.5 text-[11px]"
                        >
                          Edit / Move
                        </button>
                        <button
                          type="button"
                          onClick={() => setAsFolderCover(photo)}
                          className="btn-outline px-3 py-1.5 text-[11px]"
                        >
                          <Star size={12} /> Cover
                        </button>
                        <button
                          type="button"
                          onClick={() => setAsMainProfile(photo)}
                          className="btn-outline px-3 py-1.5 text-[11px]"
                        >
                          <UserCircle2 size={12} /> Main Photo
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5">
                        <div className="flex gap-1">
                          {filterFolderId !== 'all' && (
                            <>
                              <button
                                type="button"
                                onClick={() => movePhoto(index, -1)}
                                disabled={index === 0}
                                title="Move up"
                                className="btn-outline px-2 py-1 text-xs disabled:opacity-40"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => movePhoto(index, 1)}
                                disabled={index === visiblePhotos.length - 1}
                                title="Move down"
                                className="btn-outline px-2 py-1 text-xs disabled:opacity-40"
                              >
                                <ArrowDown size={13} />
                              </button>
                            </>
                          )}
                        </div>

                        {confirmDeleteId === photo.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => deletePhoto(photo.id)}
                              className="rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold text-white"
                            >
                              Yes, delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="btn-outline px-2.5 py-1 text-[11px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(photo.id)}
                            className="btn-danger px-3 py-1 text-[11px]"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
