'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowDown,
  ArrowUp,
  FolderPlus,
  Loader2,
  Lock,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FOLDER_GRADIENTS } from '@/lib/constants';
import { useToast } from '@/components/ToastProvider';

type FolderItem = {
  id: string;
  name: string;
  description: string;
  coverPhotoUrl: string | null;
  coverPhotoStorageKey: string | null;
  gradient: string;
  isLocked: boolean;
  sortOrder: number;
  photoCount: number;
};

export function AdminFoldersClient({ initialFolders }: { initialFolders: FolderItem[] }) {
  const { toast } = useToast();
  const [folders, setFolders] = useState<FolderItem[]>(initialFolders);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [gradient, setGradient] = useState<string>(FOLDER_GRADIENTS[0].value);
  const [isLocked, setIsLocked] = useState(false);
  const [coverPhotoUrl, setCoverPhotoUrl] = useState<string | null>(null);
  const [coverPhotoStorageKey, setCoverPhotoStorageKey] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<FolderItem | null>(null);
  const [deleteMode, setDeleteMode] = useState<'delete_photos' | 'move'>('move');
  const [moveTargetId, setMoveTargetId] = useState('');

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setGradient(FOLDER_GRADIENTS[0].value);
    setIsLocked(false);
    setCoverPhotoUrl(null);
    setCoverPhotoStorageKey(null);
  }

  function startEdit(f: FolderItem) {
    setEditingId(f.id);
    setName(f.name);
    setDescription(f.description);
    setGradient(f.gradient);
    setIsLocked(f.isLocked);
    setCoverPhotoUrl(f.coverPhotoUrl);
    setCoverPhotoStorageKey(f.coverPhotoStorageKey);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('subfolder', 'covers');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Cover upload failed.', 'error');
        return;
      }
      setCoverPhotoUrl(data.url);
      setCoverPhotoStorageKey(data.storageKey);
      toast('Cover image uploaded! Save the folder to keep it.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        gradient,
        isLocked,
        coverPhotoUrl,
        coverPhotoStorageKey,
      };
      const res = await fetch(
        editingId ? `/api/admin/folders/${editingId}` : '/api/admin/folders',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Could not save folder.', 'error');
        return;
      }
      if (editingId) {
        setFolders((prev) => prev.map((f) => (f.id === editingId ? data.folder : f)));
        toast('Folder updated!');
      } else {
        setFolders((prev) => [...prev, data.folder]);
        toast('Folder created!');
      }
      resetForm();
    } finally {
      setBusy(false);
    }
  }

  async function moveOrder(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= folders.length) return;
    const copy = [...folders];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    setFolders(copy);

    const res = await fetch('/api/admin/folders/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: copy.map((f) => f.id) }),
    });
    if (!res.ok) {
      toast('Could not save folder order.', 'error');
    } else {
      toast('Folder order updated.', 'info');
    }
  }

  function openDeleteModal(f: FolderItem) {
    setDeleteTarget(f);
    const others = folders.filter((x) => x.id !== f.id);
    if (f.photoCount > 0 && others.length > 0) {
      setDeleteMode('move');
      setMoveTargetId(others[0].id);
    } else {
      setDeleteMode('delete_photos');
      setMoveTargetId('');
    }
  }

  async function confirmDeleteFolder() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const qs =
        deleteTarget.photoCount > 0 && deleteMode === 'move'
          ? `?mode=move&targetFolderId=${encodeURIComponent(moveTargetId)}`
          : `?mode=delete_photos`;

      const res = await fetch(`/api/admin/folders/${deleteTarget.id}${qs}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Could not delete folder.', 'error');
        return;
      }

      setFolders((prev) => {
        const remaining = prev.filter((f) => f.id !== deleteTarget.id);
        if (deleteMode === 'move' && moveTargetId) {
          return remaining.map((f) =>
            f.id === moveTargetId
              ? { ...f, photoCount: f.photoCount + deleteTarget.photoCount }
              : f
          );
        }
        return remaining;
      });
      toast('Folder deleted.');
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-3xl font-semibold">Folders Manager</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Add, edit, lock, reorder, or delete photo folders.
      </p>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-5 sm:p-7">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
            <FolderPlus size={20} className="text-[var(--violet)]" />
            {editingId ? 'Edit Folder' : 'Add New Folder'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-outline px-3 py-1.5 text-xs">
              <X size={14} /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold">Folder Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. College Days"
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Color Theme (when no cover photo)</label>
            <select
              value={gradient}
              onChange={(e) => setGradient(e.target.value)}
              className="field mt-1.5"
            >
              {FOLDER_GRADIENTS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description shown under folder name"
              className="field mt-1.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={isLocked}
              onChange={(e) => setIsLocked(e.target.checked)}
              className="h-4 w-4 accent-[#c2187a]"
            />
            <Lock size={15} className="text-[var(--violet)]" />
            <span>Locked Folder (hidden/blurred from public visitors)</span>
          </label>

          <div className="flex items-center gap-3">
            {coverPhotoUrl && (
              <div className="relative h-12 w-16 overflow-hidden rounded-xl ring-1 ring-[var(--line)]">
                <Image src={coverPhotoUrl} alt="Cover" fill sizes="64px" className="object-cover" />
              </div>
            )}
            <label className="btn-soft cursor-pointer px-4 py-2.5 text-xs">
              {uploadingCover ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              <span>{coverPhotoUrl ? 'Change Cover' : 'Upload Cover Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverUpload}
                disabled={uploadingCover}
                className="hidden"
              />
            </label>
            {coverPhotoUrl && (
              <button
                type="button"
                onClick={() => {
                  setCoverPhotoUrl(null);
                  setCoverPhotoStorageKey(null);
                }}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        <button type="submit" disabled={busy || uploadingCover} className="btn-violet px-6 py-2.5">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <FolderPlus size={16} />}
          <span>{editingId ? 'Save Folder Changes' : 'Create Folder'}</span>
        </button>
      </form>

      {/* Folder list */}
      <h2 className="mt-8 font-display text-2xl font-semibold">
        All Folders ({folders.length})
      </h2>
      <div className="mt-3 space-y-3">
        {folders.map((f, index) => (
          <div key={f.id} className="card flex flex-wrap items-center gap-4 p-4">
            <div
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${f.gradient} text-white`}
            >
              {f.coverPhotoUrl ? (
                <Image
                  src={f.coverPhotoUrl}
                  alt={f.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  {f.isLocked ? <Lock size={20} /> : null}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-display text-lg font-semibold">
                <span className="[overflow-wrap:anywhere]">{f.name}</span>
                {f.isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--violet)]">
                    <Lock size={11} /> Locked
                  </span>
                )}
              </p>
              <p className="text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                {f.photoCount} {f.photoCount === 1 ? 'photo' : 'photos'}
                {f.description ? ` · ${f.description}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => moveOrder(index, -1)}
                disabled={index === 0}
                title="Move up"
                className="btn-outline px-2.5 py-2 disabled:opacity-40"
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => moveOrder(index, 1)}
                disabled={index === folders.length - 1}
                title="Move down"
                className="btn-outline px-2.5 py-2 disabled:opacity-40"
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                onClick={() => startEdit(f)}
                className="btn-soft px-3.5 py-2 text-xs"
              >
                <Pencil size={13} /> Edit
              </button>
              <button
                type="button"
                onClick={() => openDeleteModal(f)}
                className="btn-danger px-3.5 py-2 text-xs"
              >
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink)]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="card w-full max-w-md p-6 shadow-2xl">
            <h3 className="font-display text-2xl font-semibold text-red-800">
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h3>

            {deleteTarget.photoCount === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">
                This folder is empty. Are you sure you want to delete it?
              </p>
            ) : (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-[var(--muted)]">
                  This folder has <strong>{deleteTarget.photoCount}</strong>{' '}
                  {deleteTarget.photoCount === 1 ? 'photo' : 'photos'}. What should happen to them?
                </p>

                {folders.filter((x) => x.id !== deleteTarget.id).length > 0 && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
                    <input
                      type="radio"
                      name="deleteMode"
                      checked={deleteMode === 'move'}
                      onChange={() => setDeleteMode('move')}
                      className="mt-1 accent-[#c2187a]"
                    />
                    <span className="w-full">
                      <span className="block font-semibold">Move photos to another folder</span>
                      <select
                        value={moveTargetId}
                        onChange={(e) => setMoveTargetId(e.target.value)}
                        onClick={() => setDeleteMode('move')}
                        className="field mt-2 py-2 text-xs"
                      >
                        {folders
                          .filter((x) => x.id !== deleteTarget.id)
                          .map((other) => (
                            <option key={other.id} value={other.id}>
                              {other.name}
                            </option>
                          ))}
                      </select>
                    </span>
                  </label>
                )}

                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3">
                  <input
                    type="radio"
                    name="deleteMode"
                    checked={deleteMode === 'delete_photos'}
                    onChange={() => setDeleteMode('delete_photos')}
                    className="mt-1 accent-red-600"
                  />
                  <span>
                    <span className="block font-semibold text-red-800">
                      Delete all photos inside too
                    </span>
                    <span className="block text-xs text-red-700">
                      This permanently removes those photos from the database and Cloudinary storage.
                    </span>
                  </span>
                </label>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-outline"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteFolder}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy && <Loader2 size={15} className="animate-spin" />}
                Delete Folder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
