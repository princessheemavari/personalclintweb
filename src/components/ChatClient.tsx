'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, Loader2, RefreshCw, Send } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

type ChatMessage = {
  id: string;
  text: string;
  isRead: boolean;
  fromAdmin: boolean;
  senderName: string;
  createdAt: string;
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

export function ChatClient({
  userName,
  initialChatEnabled,
}: {
  userName: string;
  initialChatEnabled: boolean;
}) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatEnabled, setChatEnabled] = useState(initialChatEnabled);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const fetchMessages = useCallback(async (silent = false) => {
    try {
      const res = await fetch('/api/chat', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (!silent) setError(data?.error || 'Could not load chat.');
        return;
      }
      setMessages(data.messages ?? []);
      setChatEnabled(Boolean(data.chatEnabled));
      setError('');
    } catch {
      if (!silent) setError('Network error. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(() => fetchMessages(true), 4000);
    return () => clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error || 'Could not send message.';
        setError(msg);
        toast(msg, 'error');
        return;
      }
      setMessages((prev) => [...prev, data.message]);
      setText('');
    } catch {
      setError('Could not send message. Please check your internet.');
      toast('Could not send message.', 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-white px-5 py-3.5">
        <div>
          <p className="text-sm font-bold text-[var(--ink)]">
            Private chat as <span className="text-[var(--primary)]">{userName}</span>
          </p>
          <p className="text-xs text-[var(--muted)]">
            Updates automatically every few seconds
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchMessages()}
          className="btn-soft px-3 py-1.5 text-xs"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div className="flex h-[26rem] flex-col gap-3 overflow-y-auto bg-[var(--surface-2)] p-4 sm:p-5">
        {loading ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-sm text-[var(--muted)]">
            <Loader2 size={18} className="animate-spin" /> Loading your messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <p className="font-display text-lg font-semibold text-[var(--ink)]">
              Say hello to Ashini!
            </p>
            <p className="mt-1 max-w-xs text-sm text-[var(--muted)]">
              No messages yet. Write a friendly message below to start your private conversation.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm sm:max-w-[75%] ${
                m.fromAdmin
                  ? 'self-start rounded-bl-md bg-white text-[var(--ink)]'
                  : 'self-end rounded-br-md bg-[var(--primary)] text-white'
              }`}
            >
              <p
                className={`text-[11px] font-bold ${
                  m.fromAdmin ? 'text-[var(--violet)]' : 'text-pink-100'
                }`}
              >
                {m.fromAdmin ? 'Ashini' : 'You'}
              </p>
              <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                {m.text}
              </p>
              <p
                className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                  m.fromAdmin ? 'text-[var(--muted)]' : 'text-pink-100'
                }`}
              >
                <span>{fmtTime(m.createdAt)}</span>
                {!m.fromAdmin &&
                  (m.isRead ? (
                    <span className="inline-flex items-center gap-0.5" title="Read by Ashini">
                      <CheckCheck size={13} /> Read
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5" title="Sent">
                      <Check size={13} /> Sent
                    </span>
                  ))}
              </p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {!chatEnabled ? (
        <div className="border-t border-[var(--line)] bg-amber-50 px-5 py-4 text-center text-sm font-medium text-amber-900">
          Chat is closed right now. You can still read your previous messages above.
        </div>
      ) : (
        <form onSubmit={handleSend} className="border-t border-[var(--line)] bg-white p-4">
          {error && (
            <p className="mb-2.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend(e);
                }
              }}
              rows={2}
              maxLength={1500}
              placeholder="Write a friendly message to Ashini..."
              className="field resize-none"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="btn-primary h-11 shrink-0 px-5"
            >
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">
            Press Enter to send · Shift+Enter for a new line · Max 1500 characters
          </p>
        </form>
      )}
    </div>
  );
}
