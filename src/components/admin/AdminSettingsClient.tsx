'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { Check, KeyRound, Loader2, Settings } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

type SettingsData = {
  id: string;
  siteTitle: string;
  chatEnabled: boolean;
  registrationEnabled: boolean;
  lockedFolderAccess: 'ADMIN_ONLY' | 'APPROVED_VISITORS';
  chatRulesText: string;
};

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: SettingsData;
}) {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SettingsData>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteTitle: settings.siteTitle,
          chatEnabled: settings.chatEnabled,
          registrationEnabled: settings.registrationEnabled,
          lockedFolderAccess: settings.lockedFolderAccess,
          chatRulesText: settings.chatRulesText,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Could not save settings.', 'error');
        return;
      }
      setSettings(data.settings);
      toast('Website settings saved!');
    } finally {
      setSavingSettings(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast('New passwords do not match.', 'error');
      return;
    }
    setChangingPass(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Could not change password.', 'error');
        return;
      }
      toast('Password changed! Signing you out so you can sign in with your new password.');
      setTimeout(() => {
        signOut({ callbackUrl: '/admin/login' });
      }, 1500);
    } finally {
      setChangingPass(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Control chat, visitor registration, locked folders, rules, and your admin password.
        </p>
      </div>

      {/* General Settings */}
      <form onSubmit={saveSettings} className="card space-y-5 p-6 sm:p-8">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <Settings size={20} className="text-[var(--violet)]" /> Website &amp; Chat Controls
        </h2>

        <div>
          <label className="block text-sm font-semibold">Website Title</label>
          <input
            required
            value={settings.siteTitle}
            onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })}
            className="field mt-1.5"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] p-4">
            <div>
              <p className="text-sm font-bold">Private Chat</p>
              <p className="text-xs text-[var(--muted)]">
                Turn OFF to show &ldquo;Chat is closed right now&rdquo;
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.chatEnabled}
              onChange={(e) => setSettings({ ...settings, chatEnabled: e.target.checked })}
              className="h-5 w-5 shrink-0 accent-[#c2187a]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] p-4">
            <div>
              <p className="text-sm font-bold">New Registration</p>
              <p className="text-xs text-[var(--muted)]">
                Allow new visitors to create accounts
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.registrationEnabled}
              onChange={(e) =>
                setSettings({ ...settings, registrationEnabled: e.target.checked })
              }
              className="h-5 w-5 shrink-0 accent-[#c2187a]"
            />
          </label>
        </div>

        <div>
          <label className="block text-sm font-semibold">Who can view Locked folders?</label>
          <select
            value={settings.lockedFolderAccess}
            onChange={(e) =>
              setSettings({
                ...settings,
                lockedFolderAccess: e.target.value as 'ADMIN_ONLY' | 'APPROVED_VISITORS',
              })
            }
            className="field mt-1.5"
          >
            <option value="ADMIN_ONLY">Only Admin (Ashini only)</option>
            <option value="APPROVED_VISITORS">
              Admin + Approved Logged-in Visitors (approve in Visitors page)
            </option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold">
            Chat &amp; Website Rules (one rule per line)
          </label>
          <textarea
            rows={6}
            required
            value={settings.chatRulesText}
            onChange={(e) => setSettings({ ...settings, chatRulesText: e.target.value })}
            className="field mt-1.5"
          />
        </div>

        <button type="submit" disabled={savingSettings} className="btn-primary px-6 py-3">
          {savingSettings ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </form>

      {/* Change Admin Password */}
      <form onSubmit={changePassword} className="card space-y-4 p-6 sm:p-8">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <KeyRound size={20} className="text-[var(--primary)]" /> Change Admin Password
        </h2>
        <p className="text-xs text-[var(--muted)]">
          For security, changing your password automatically signs out all existing sessions.
        </p>

        <div>
          <label className="block text-sm font-semibold">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="field mt-1.5"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold">New Password (min 10 chars)</label>
            <input
              type="password"
              required
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={10}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="field mt-1.5"
            />
          </div>
        </div>

        <button type="submit" disabled={changingPass} className="btn-violet px-6 py-3">
          {changingPass ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
          <span>{changingPass ? 'Updating...' : 'Change Password'}</span>
        </button>
      </form>
    </div>
  );
}
