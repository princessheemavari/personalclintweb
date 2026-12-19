'use client';

import { useState } from 'react';
import { Ban, CheckCircle2, Lock, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

type VisitorItem = {
  id: string;
  name: string;
  email: string;
  isBlocked: boolean;
  isApprovedForLocked: boolean;
  emailVerified: boolean;
  createdAt: string;
  messageCount: number;
  lastMessageAt: string | null;
  lastMessageText: string | null;
};

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AdminVisitorsClient({
  initialVisitors,
}: {
  initialVisitors: VisitorItem[];
}) {
  const { toast } = useToast();
  const [visitors, setVisitors] = useState<VisitorItem[]>(initialVisitors);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function toggleField(
    v: VisitorItem,
    field: 'isBlocked' | 'isApprovedForLocked'
  ) {
    const nextValue = !v[field];
    const res = await fetch(`/api/admin/visitors/${v.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: nextValue }),
    });
    if (!res.ok) {
      toast('Could not update visitor.', 'error');
      return;
    }
    setVisitors((prev) =>
      prev.map((item) => (item.id === v.id ? { ...item, [field]: nextValue } : item))
    );
    if (field === 'isBlocked') {
      toast(nextValue ? `${v.name} blocked.` : `${v.name} unblocked.`);
    } else {
      toast(
        nextValue
          ? `${v.name} approved for locked folders!`
          : `Locked folder access revoked for ${v.name}.`
      );
    }
  }

  async function deleteVisitor(v: VisitorItem) {
    const res = await fetch(`/api/admin/visitors/${v.id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast('Could not delete visitor account.', 'error');
      return;
    }
    setVisitors((prev) => prev.filter((item) => item.id !== v.id));
    setConfirmDeleteId(null);
    toast('Visitor account deleted.');
  }

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-3xl font-semibold">Visitors Manager</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Manage registered visitors, block troublemakers, or approve trusted friends for locked folders.
      </p>

      {visitors.length === 0 ? (
        <div className="card mt-6 px-6 py-16 text-center">
          <Users size={30} className="mx-auto text-[var(--primary)]" />
          <p className="mt-3 font-display text-xl font-semibold">No registered visitors yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            When visitors sign up to chat with you, they will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {visitors.map((v) => (
            <article key={v.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-semibold">{v.name}</h2>
                    {v.emailVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 size={11} /> Verified
                      </span>
                    )}
                    {v.isApprovedForLocked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--violet)]">
                        <Lock size={11} /> Locked Access
                      </span>
                    )}
                    {v.isBlocked && (
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                        Blocked
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
                    {v.email}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Joined: <strong>{fmtDate(v.createdAt)}</strong> · Messages:{' '}
                    <strong>{v.messageCount}</strong> · Last message:{' '}
                    <strong>{fmtDate(v.lastMessageAt)}</strong>
                  </p>
                  {v.lastMessageText && (
                    <p className="mt-1 line-clamp-1 rounded-xl bg-[var(--surface-2)] px-3 py-1.5 text-xs text-[var(--ink)]">
                      &ldquo;{v.lastMessageText}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleField(v, 'isApprovedForLocked')}
                    className={
                      v.isApprovedForLocked
                        ? 'btn-outline px-3.5 py-2 text-xs'
                        : 'btn-soft px-3.5 py-2 text-xs'
                    }
                  >
                    <Lock size={13} />
                    {v.isApprovedForLocked ? 'Revoke Locked' : 'Approve Locked'}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleField(v, 'isBlocked')}
                    className={
                      v.isBlocked
                        ? 'btn-soft px-3.5 py-2 text-xs'
                        : 'btn-danger px-3.5 py-2 text-xs'
                    }
                  >
                    {v.isBlocked ? (
                      <>
                        <ShieldCheck size={13} /> Unblock
                      </>
                    ) : (
                      <>
                        <Ban size={13} /> Block
                      </>
                    )}
                  </button>

                  {confirmDeleteId === v.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => deleteVisitor(v)}
                        className="rounded-full bg-red-600 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-outline px-3 py-2 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(v.id)}
                      className="btn-outline px-3.5 py-2 text-xs text-red-700"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
