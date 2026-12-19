'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CheckCheck,
  Inbox,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

type ConversationSummary = {
  id: string;
  visitor: {
    id: string;
    name: string;
    email: string;
    isBlocked: boolean;
    isApprovedForLocked: boolean;
  };
  unreadCount: number;
  lastMessage: {
    text: string;
    fromAdmin: boolean;
    createdAt: string;
  } | null;
  updatedAt: string;
};

type ThreadMessage = {
  id: string;
  text: string;
  isRead: boolean;
  fromAdmin: boolean;
  senderName: string;
  createdAt: string;
};

type ThreadDetail = {
  id: string;
  visitor: {
    id: string;
    name: string;
    email: string;
    isBlocked: boolean;
    isApprovedForLocked: boolean;
  };
  messages: ThreadMessage[];
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminMessagesClient() {
  const { toast } = useToast();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmDeleteConv, setConfirmDeleteConv] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/messages', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok) return;
      setConversations(data.conversations ?? []);
    } catch {
      // Ignore transient polling network hiccups
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadThread = useCallback(async (id: string, silent = false) => {
    if (!silent) setLoadingThread(true);
    try {
      const res = await fetch(`/api/admin/messages/${id}`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (!silent) toast(data?.error || 'Could not load conversation.', 'error');
        return;
      }
      setThread(data.conversation);
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
      );
    } catch {
      if (!silent) toast('Network error while opening chat.', 'error');
    } finally {
      if (!silent) setLoadingThread(false);
    }
  }, [toast]);

  useEffect(() => {
    loadList();
    const timer = setInterval(() => {
      loadList();
      if (activeId) loadThread(activeId, true);
    }, 5000);
    return () => clearInterval(timer);
  }, [loadList, loadThread, activeId]);

  async function selectConversation(id: string) {
    setActiveId(id);
    setConfirmDeleteConv(false);
    await loadThread(id);
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !replyText.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/admin/messages/${activeId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: replyText.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || 'Could not send reply.', 'error');
        return;
      }
      setThread((prev) =>
        prev ? { ...prev, messages: [...prev.messages, data.message] } : prev
      );
      setReplyText('');
      toast('Reply sent!');
      loadList();
    } finally {
      setSending(false);
    }
  }

  async function deleteMessage(messageId: string) {
    const res = await fetch(`/api/admin/messages/item/${messageId}`, { method: 'DELETE' });
    if (!res.ok) {
      toast('Could not delete message.', 'error');
      return;
    }
    setThread((prev) =>
      prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== messageId) } : prev
    );
    toast('Message deleted.');
    loadList();
  }

  async function deleteConversation() {
    if (!activeId) return;
    const res = await fetch(`/api/admin/messages/${activeId}`, { method: 'DELETE' });
    if (!res.ok) {
      toast('Could not delete conversation.', 'error');
      return;
    }
    setConversations((prev) => prev.filter((c) => c.id !== activeId));
    setActiveId(null);
    setThread(null);
    setConfirmDeleteConv(false);
    toast('Conversation deleted.');
  }

  async function toggleBlockVisitor() {
    if (!thread) return;
    const nextBlocked = !thread.visitor.isBlocked;
    const res = await fetch(`/api/admin/visitors/${thread.visitor.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isBlocked: nextBlocked }),
    });
    if (!res.ok) {
      toast('Could not update visitor status.', 'error');
      return;
    }
    setThread((prev) =>
      prev ? { ...prev, visitor: { ...prev.visitor, isBlocked: nextBlocked } } : prev
    );
    setConversations((prev) =>
      prev.map((c) =>
        c.visitor.id === thread.visitor.id
          ? { ...c, visitor: { ...c.visitor, isBlocked: nextBlocked } }
          : c
      )
    );
    toast(nextBlocked ? 'Visitor blocked.' : 'Visitor unblocked.');
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Messages Inbox</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Private 1-to-1 conversations from visitors. Only you can see this inbox.
          </p>
        </div>
        <button type="button" onClick={loadList} className="btn-soft">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* Conversations list */}
        <section className="card flex max-h-[38rem] flex-col overflow-hidden">
          <div className="border-b border-[var(--line)] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Conversations ({conversations.length})
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingList ? (
              <p className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--muted)]">
                <Loader2 size={16} className="animate-spin" /> Loading...
              </p>
            ) : conversations.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <Inbox size={28} className="mx-auto text-[var(--primary)]" />
                <p className="mt-2 text-sm font-semibold">No messages yet</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  When a logged-in visitor texts you, their chat appears here.
                </p>
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectConversation(c.id)}
                  className={`w-full border-b border-[var(--line)]/60 px-4 py-3.5 text-left transition ${
                    activeId === c.id ? 'bg-[var(--surface-2)]' : 'hover:bg-pink-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-bold text-[var(--ink)]">
                      {c.visitor.name}
                      {c.visitor.isBlocked && (
                        <span className="ml-1.5 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                          Blocked
                        </span>
                      )}
                    </p>
                    {c.unreadCount > 0 && (
                      <span className="shrink-0 rounded-full bg-[var(--primary)] px-2 py-0.5 text-[11px] font-bold text-white">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {c.lastMessage
                      ? `${c.lastMessage.fromAdmin ? 'You: ' : ''}${c.lastMessage.text}`
                      : c.visitor.email}
                  </p>
                  {c.lastMessage && (
                    <p className="mt-1 text-[10px] text-[var(--muted)]">
                      {fmtTime(c.lastMessage.createdAt)}
                    </p>
                  )}
                </button>
              ))
            )}
          </div>
        </section>

        {/* Thread view */}
        <section className="card flex min-h-[30rem] max-h-[38rem] flex-col overflow-hidden">
          {!activeId ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <Inbox size={34} className="text-[var(--violet)]" />
              <p className="mt-3 font-display text-xl font-semibold">Select a conversation</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Pick a visitor on the left to read their messages and reply as Ashini.
              </p>
            </div>
          ) : loadingThread || !thread ? (
            <div className="flex flex-1 items-center justify-center gap-2 text-sm text-[var(--muted)]">
              <Loader2 size={18} className="animate-spin" /> Opening chat...
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-white px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--ink)]">
                    {thread.visitor.name}
                  </p>
                  <p className="truncate text-xs text-[var(--muted)]">{thread.visitor.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleBlockVisitor}
                    className={
                      thread.visitor.isBlocked
                        ? 'btn-soft px-3 py-1.5 text-xs'
                        : 'btn-danger px-3 py-1.5 text-xs'
                    }
                  >
                    {thread.visitor.isBlocked ? (
                      <>
                        <ShieldCheck size={13} /> Unblock
                      </>
                    ) : (
                      <>
                        <Ban size={13} /> Block
                      </>
                    )}
                  </button>
                  {confirmDeleteConv ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={deleteConversation}
                        className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteConv(false)}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteConv(true)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      <Trash2 size={13} /> Delete Chat
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[var(--surface-2)] p-4">
                {thread.messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[var(--muted)]">
                    No messages in this thread yet.
                  </p>
                ) : (
                  thread.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`group relative max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm ${
                        m.fromAdmin
                          ? 'self-end rounded-br-md bg-[var(--primary)] text-white'
                          : 'self-start rounded-bl-md bg-white text-[var(--ink)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p
                          className={`text-[11px] font-bold ${
                            m.fromAdmin ? 'text-pink-100' : 'text-[var(--violet)]'
                          }`}
                        >
                          {m.senderName}
                        </p>
                        <button
                          type="button"
                          onClick={() => deleteMessage(m.id)}
                          title="Delete message"
                          className={`opacity-60 hover:opacity-100 ${
                            m.fromAdmin ? 'text-white' : 'text-red-600'
                          }`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                        {m.text}
                      </p>
                      <p
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          m.fromAdmin ? 'text-pink-100' : 'text-[var(--muted)]'
                        }`}
                      >
                        <span>{fmtTime(m.createdAt)}</span>
                        {m.fromAdmin &&
                          (m.isRead ? <CheckCheck size={12} /> : <Check size={12} />)}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={sendReply} className="border-t border-[var(--line)] bg-white p-3.5">
                <div className="flex items-end gap-2">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendReply(e);
                      }
                    }}
                    rows={2}
                    placeholder={`Reply as Ashini to ${thread.visitor.name}...`}
                    className="field resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="btn-primary h-11 shrink-0 px-5"
                  >
                    {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
