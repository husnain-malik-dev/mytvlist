"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  /** id of the heading that names the dialog. */
  labelledBy: string;
  describedBy?: string;
  /** "alertdialog" for confirmations that interrupt (e.g. delete). */
  role?: "dialog" | "alertdialog";
  /** Blocks closing (e.g. while saving). */
  busy?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * The one dialog used across the site. Rendered into <body> through a portal
 * so it is always positioned against the viewport: a `position: fixed`
 * element inside a transformed or filtered ancestor is positioned against
 * that ancestor instead, which made dialogs open off-center on some pages.
 *
 * - Escape and the backdrop close it (unless busy); page scroll is locked.
 * - Focus moves in (to [data-autofocus] or the first control), Tab is
 *   trapped inside, and focus returns to the opener on close.
 * - Always a centered card, with breathing room on every side on phones.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  describedBy,
  role = "dialog",
  busy = false,
  className,
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  // Latest values for the key handler, without re-running the effect below.
  const latest = useRef({ onClose, busy });
  useEffect(() => {
    latest.current = { onClose, busy };
  });

  // Depends only on `open`, so re-renders can't leave the page scroll-locked.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const initial =
      panel?.querySelector<HTMLElement>("[data-autofocus]") ??
      Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).find((element) => !element.dataset.modalClose);
    initial?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!latest.current.busy) latest.current.onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in-0 duration-200"
        onClick={() => !busy && onClose()}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className={cn(
          "relative z-10 flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-y-auto overscroll-contain rounded-2xl border border-border bg-popover p-5 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)] animate-in fade-in-0 zoom-in-95 duration-200 sm:max-h-[88dvh] sm:p-6",
          className,
        )}
      >
        <button
          type="button"
          aria-label="Close dialog"
          data-modal-close="true"
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
          onClick={onClose}
          disabled={busy}
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
