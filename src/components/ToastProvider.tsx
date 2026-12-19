'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
type ToastItem = { id: number; kind: ToastKind; message: string };

const ToastContext = createContext<{
  toast: (message: string, kind?: ToastKind) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const remove = (id: number) => setItems((prev) => prev.filter((i) => i.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-20 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur ${
              item.kind === 'error'
                ? 'border-red-200 bg-red-50/95 text-red-800'
                : item.kind === 'info'
                ? 'border-[var(--line)] bg-white/95 text-[var(--ink)]'
                : 'border-pink-200 bg-white/95 text-[var(--primary-dark)]'
            }`}
          >
            {item.kind === 'error' ? (
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            ) : item.kind === 'info' ? (
              <Info size={18} className="mt-0.5 shrink-0 text-[var(--violet)]" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--primary)]" />
            )}
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              onClick={() => remove(item.id)}
              aria-label="Close notification"
              className="shrink-0 opacity-60 hover:opacity-100"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
