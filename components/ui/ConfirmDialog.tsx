'use client';

import { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { useDialogBehaviour } from '@/components/ui/Modal';

interface ConfirmDialogProps {
  open: boolean;
  /** Ignored while `busy` — a destructive action must not be abandoned mid-flight. */
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  /**
   * What exactly is about to happen. Name the specific record where possible —
   * "Delete Transaction?" alone leaves the user guessing which row they hit.
   */
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  icon?: React.ReactNode;
  /** `destructive` paints the confirm button red and is the default. */
  tone?: 'destructive' | 'neutral';
}

/**
 * Confirmation prompt for irreversible actions.
 *
 * Uses `role="alertdialog"`, which tells assistive tech to interrupt rather
 * than wait its turn, and gets Escape / focus trap / focus restore / scroll
 * lock from `useDialogBehaviour`.
 *
 * Initial focus deliberately lands on Cancel, not Confirm: pressing Enter on a
 * dialog you did not expect should not delete anything.
 */
export default function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  icon,
  tone = 'destructive',
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useDialogBehaviour(open, onCancel, panelRef, { closeOnEscape: !busy });

  const confirmClasses =
    tone === 'destructive'
      // --danger clears 4.5:1 against --destructive-foreground. The previous
      // `bg-red-500 text-white` measured 3.76:1 and failed WCAG 1.4.3 — on the
      // one control in the app that destroys data.
      ? 'bg-danger hover:bg-danger/90 text-destructive-foreground'
      : 'bg-foreground hover:opacity-90 text-background';

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !busy && onCancel()}
            aria-hidden="true"
            className="fixed inset-0 bg-black/40 dark:bg-black/60 z-50 backdrop-blur-sm"
          />
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-description"
            tabIndex={-1}
            className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm bg-background rounded-3xl border border-border/50 shadow-2xl p-6 outline-none"
          >
            <div className="flex flex-col items-center text-center">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${
                  tone === 'destructive'
                    ? 'bg-danger-subtle text-danger-foreground'
                    : 'bg-secondary text-foreground'
                }`}
              >
                {icon ?? <AlertTriangle size={24} aria-hidden="true" />}
              </div>
              <h2 id="confirm-dialog-title" className="text-lg font-bold text-foreground mb-1">
                {title}
              </h2>
              <div id="confirm-dialog-description" className="text-sm text-muted-foreground mb-6">
                {description}
              </div>
              <div className="flex gap-3 w-full">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={busy}
                  className="flex-1 h-11 rounded-xl bg-secondary hover:bg-muted border border-border/40 text-foreground font-semibold text-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={busy}
                  className={`flex-1 h-11 rounded-xl font-semibold text-sm transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 ${confirmClasses}`}
                >
                  {busy ? (
                    <>
                      <span
                        className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin"
                        aria-hidden="true"
                      />
                      <span className="sr-only">Working…</span>
                    </>
                  ) : (
                    confirmLabel
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
