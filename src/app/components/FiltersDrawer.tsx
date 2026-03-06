"use client";

import { useEffect, useRef } from "react";

type FiltersDrawerProps = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
};

export function FiltersDrawer({ open, onClose, title, children }: FiltersDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const focusables = panelRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusables?.[0] as HTMLElement | undefined;
    first?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[26]" role="dialog" aria-modal="true" aria-label={title}>
      {/* Backdrop - click to close */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[rgb(var(--text))]/40 transition-opacity"
        aria-label="Close"
      />
      {/* Panel - slides from left */}
      <div
        ref={panelRef}
        className="absolute left-0 top-0 bottom-0 w-[min(100vw-2rem,280px)] max-w-full overflow-y-auto border-r border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3">
          <span className="text-lg font-semibold text-[rgb(var(--text))]">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--border))]/50 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}
