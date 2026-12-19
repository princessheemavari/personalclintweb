'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Camera, Check, Loader2, Trash2, Upload } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

type ProfileData = {
  id: string;
  name: string;
  tagline: string;
  bio: string;
  city: string;
  college: string;
  languages: string;
  interests: string;
  email: string;
  facebook: string;
  instagram: string;
  mainPhotoUrl: string | null;
  mainPhotoStorageKey: string | null;
};

export function AdminProfileClient({ initialProfile }: { initialProfile: ProfileData }) {
  const { toast } = useToast();
  const [form, setForm] = useState<ProfileData>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('subfolder', 'profile');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Photo upload failed.', 'error');
        return;
      }
      setForm((prev) => ({
        ...prev,
        mainPhotoUrl: data.url,
        mainPhotoStorageKey: data.storageKey,
      }));
      toast('Photo uploaded! Tap "Save Profile" to publish it.');
    } catch {
      toast('Upload error. Please try again.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          tagline: form.tagline,
          bio: form.bio,
          city: form.city,
          college: form.college,
          languages: form.languages,
          interests: form.interests,
          email: form.email,
          facebook: form.facebook,
          instagram: form.instagram,
          mainPhotoUrl: form.mainPhotoUrl,
          mainPhotoStorageKey: form.mainPhotoStorageKey,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Could not save profile.', 'error');
        return;
      }
      setForm(data.profile);
      toast('Profile saved! Your public website is updated.');
    } catch {
      toast('Network error while saving profile.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-semibold">Profile &amp; Bio Editor</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Changes here update your public home page immediately when you click Save.
      </p>

      <form onSubmit={handleSave} className="card mt-6 space-y-6 p-6 sm:p-8">
        {/* Main photo upload */}
        <div className="flex flex-wrap items-center gap-5 rounded-3xl bg-[var(--surface-2)] p-5">
          <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-pink-400 to-[var(--violet)] text-white shadow-md">
            {form.mainPhotoUrl ? (
              <Image
                src={form.mainPhotoUrl}
                alt={form.name}
                fill
                sizes="112px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                <Camera size={24} />
                <span className="text-[10px] font-medium">No photo</span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <h2 className="font-display text-lg font-semibold">Main Profile Photo</h2>
            <p className="text-xs text-[var(--muted)]">
              Upload a JPG, PNG, or WEBP photo (max 5 MB). Remember to tap Save Profile below.
            </p>
            <div className="flex flex-wrap gap-2">
              <label className="btn-primary cursor-pointer px-4 py-2 text-xs">
                {uploading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Upload size={15} />
                )}
                <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              {form.mainPhotoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      mainPhotoUrl: null,
                      mainPhotoStorageKey: null,
                    }))
                  }
                  className="btn-danger px-4 py-2 text-xs"
                >
                  <Trash2 size={14} /> Remove Photo
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">City</label>
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="field mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold">Tagline</label>
            <input
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="field mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold">Bio / About Me</label>
            <textarea
              required
              rows={4}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">College</label>
            <input
              required
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Languages</label>
            <input
              value={form.languages}
              onChange={(e) => setForm({ ...form, languages: e.target.value })}
              placeholder="Tamil, English"
              className="field mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold">Interests</label>
            <input
              value={form.interests}
              onChange={(e) => setForm({ ...form, interests: e.target.value })}
              placeholder="Photography, music, cafés, travel..."
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Public Contact Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Facebook Profile URL</label>
            <input
              type="url"
              value={form.facebook}
              onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              placeholder="https://www.facebook.com/..."
              className="field mt-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold">
              Instagram (optional — leave empty to hide from website)
            </label>
            <input
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              placeholder="@yourhandle or https://instagram.com/yourhandle"
              className="field mt-1.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button type="submit" disabled={saving || uploading} className="btn-primary px-6 py-3">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => setForm(initialProfile)}
            className="btn-outline px-5 py-3"
          >
            Reset Unsaved
          </button>
        </div>
      </form>
    </div>
  );
}
