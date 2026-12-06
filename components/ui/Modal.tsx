'use client';

import { useCallback, useEffect, useId, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Selector for everything the browser will let you Tab to. `:not([disabled])`
 * and the negative-tabindex exclusion matter — a disabled submit button inside
 * a saving form would otherwise become the trap's boundary.
 */
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function focusableWithin(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    // `offsetParent === null` catches `display: none` ancestors; collapsed
    // accordion sections inside a modal are common here.
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

/**
 * Wires up the four behaviours every dialog needs and none of this app's
 * dialogs had: Escape to dismiss, a Tab loop confined to the panel, focus
 * returned to whatever opened it, and a scroll lock on the page behind.
 *
 * Exported separately from `<Modal>` because a few call sites render their own
 * panel markup (settlement confirmations, the nav drawer) and only need the
 * behaviour.
 */
export function useDialogBehaviour(
  open: boolean,
  onClose: () => void,
  panelRef: React.RefObject<HTMLElement | null>,
  { closeOnEscape = true }: { closeOnEscape?: boolean } = {}
) {
  // Held in a ref so the cleanup that restores focus doesn't re-run when the
  // caller passes a new `onClose` identity on every render.
  const restoreFocusTo = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  // Deliberately no dependency array: this runs after every commit, so the ref
  // always holds the latest `onClose` without that identity being a dependency
  // of the main effect below (which would tear down the focus trap and restore
  // focus mid-dialog every time the parent re-renders).
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;

    restoreFocusTo.current = document.activeElement as HTMLElement | null;

    // Move focus into the dialog. Without this, a screen reader stays parked on
    // the trigger and reads the page behind the modal.
    const panel = panelRef.current;
    if (panel) {
      const first = focusableWithin(panel)[0];
      (first ?? panel).focus({ preventScroll: true });
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && closeOnEscape) {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key !== 'Tab') return;

      const el = panelRef.current;
      if (!el) return;

      const items = focusableWithin(el);
      if (items.length === 0) {
        // Nothing tabbable inside — keep focus pinned to the panel rather than
        // letting Tab wander into the page behind.
        e.preventDefault();
        el.focus({ preventScroll: true });
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || !el.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);

    // Scroll lock. The dashboard shell is `fixed inset-0` with an inner
    // scroller, so locking `body` alone is not enough — the scroller behind the
    // backdrop would still respond to the wheel.
    const { body } = document;
    const previousBodyOverflow = body.style.overflow;
    const scroller = document.querySelector<HTMLElement>('[data-scroll-container]');
    const previousScrollerOverflow = scroller?.style.overflow ?? '';
    body.style.overflow = 'hidden';
    if (scroller) scroller.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      body.style.overflow = previousBodyOverflow;
      if (scroller) scroller.style.overflow = previousScrollerOverflow;

      // Only restore focus if it is still somewhere inside (or was lost to
      // `body` when the panel unmounted). If the user has since clicked
      // elsewhere, yanking focus back would be worse than leaving it.
      const active = document.activeElement;
      if (!active || active === body) {
        restoreFocusTo.current?.focus({ preventScroll: true });
      }
    };
  }, [open, closeOnEscape, panelRef]);
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  /**
   * The dialog's accessible name. Applied as `aria-label`, not a rendered
   * heading — every call site already draws its own visible header, and a
   * second sr-only heading would show up as a duplicate in the a11y tree.
   */
  title: string;
  description?: string;
  children: React.ReactNode;
  /** Extra classes for the panel, e.g. a wider `max-w-*`. */
  className?: string;
  /** Disable dismissal while a destructive action is in flight. */
  dismissable?: boolean;
}

/**
 * Centred dialog with the app's existing spring/scale entrance preserved.
 *
 * The panel is `max-h-[85dvh]` — `dvh`, not `vh`, so the bottom of a long
 * dialog is not hidden under the mobile browser's collapsing address bar.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className = 'max-w-sm',
  dismissable = true,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const descriptionId = useId();

  useDialogBehaviour(open, onClose, panelRef, { closeOnEscape: dismissable });

  const requestClose = useCallback(() => {
    if (dismissable) onClose();
  }, [dismissable, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={requestClose}
            // The backdrop is decorative: Escape and the close button are the
            // real affordances, so it must not be announced or reachable.
            aria-hidden="true"
            className="fixed inset-0 bg-black/40 dark:bg-black/60 z-50 backdrop-blur-sm"
          />

          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, y: '-45%', x: '-50%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            aria-describedby={description ? descriptionId : undefined}
            tabIndex={-1}
            style={{ maxHeight: '85dvh' }}
            className={`fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] ${className} bg-background rounded-3xl border border-border/50 shadow-2xl flex flex-col overflow-hidden outline-none`}
          >
            {description && (
              <p id={descriptionId} className="sr-only">
                {description}
              </p>
            )}
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
