import React, { useEffect, useRef } from 'react';
import { Loader2, X, AlertTriangle } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/components/animations/gsapConfig';
import { MOTION_EASE, getResponsiveMotionProfile } from '@/components/animations/motionSystem';

export function AdminPageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-zinc-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function AdminCard({ title, subtitle, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:p-6 ${className}`}>
      {(title || subtitle) && (
        <div className="mb-4 border-b border-white/[0.06] pb-3 sm:mb-5 sm:pb-4">
          {title && <h2 className="text-base font-bold text-white">{title}</h2>}
          {subtitle && <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminField({ label, htmlFor, error, hint, required, children }) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-zinc-300">
          {label} {required && <span className="text-[#ff5c00]">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export const adminInputClass =
  'w-full rounded-xl border border-white/10 bg-[#15151c] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition-colors focus:border-[#ff5c00] focus:outline-none disabled:opacity-60';

export function AdminToggle({ id, label, description, checked, onChange }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#14141b] px-4 py-3"
    >
      <div className="min-w-0 flex-1">
        <span className="text-xs font-semibold text-white">{label}</span>
        {description && <p className="mt-0.5 text-[11px] text-zinc-400">{description}</p>}
      </div>
      <input
        id={id}
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-[#ff5c00]"
      />
    </label>
  );
}

export function AdminBadge({ children, variant = 'default' }) {
  const styles = {
    default: 'border-white/10 bg-white/[0.05] text-zinc-300',
    orange: 'border-[#ff5c00]/35 bg-[#ff5c00]/15 text-[#ff8a47]',
    green: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
    red: 'border-red-500/35 bg-red-500/15 text-red-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${styles[variant] || styles.default}`}>
      {children}
    </span>
  );
}

export function AdminLoadingState({ label = 'Loading records...' }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/[0.08] bg-[#101015] py-16 text-sm text-zinc-400">
      <Loader2 className="h-5 w-5 animate-spin text-[#ff5c00]" />
      <span>{label}</span>
    </div>
  );
}

export function AdminModal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);

    let ctx = null;
    if (!prefersReducedMotion() && backdropRef.current && panelRef.current) {
      const profile = getResponsiveMotionProfile();
      ctx = gsap.context(() => {
        gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: profile.modalIn * 0.8, ease: 'power2.out' });
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, y: 12, scale: 0.965 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: profile.modalIn,
            ease: MOTION_EASE.modalIn,
            clearProps: 'transform,opacity',
          },
        );
      });
    }

    return () => {
      ctx?.revert();
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/75 p-3 pt-8 pb-10 backdrop-blur-sm sm:p-4 sm:pt-16 sm:pb-12"
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} rounded-2xl border border-white/12 bg-[#111116] shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5 sm:px-6 sm:py-4">
          <h2 className="min-w-0 truncate text-base font-bold text-white">{title}</h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="ui-press shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, busy }) {
  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    cancelButtonRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);

    let ctx = null;
    if (!prefersReducedMotion() && backdropRef.current && panelRef.current) {
      const profile = getResponsiveMotionProfile();
      ctx = gsap.context(() => {
        gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: profile.modalIn * 0.75, ease: 'power2.out' });
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, y: 10, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: profile.modalIn,
            ease: MOTION_EASE.modalIn,
            clearProps: 'transform,opacity',
          },
        );
      });
    }

    return () => {
      ctx?.revert();
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocused?.focus();
    };
  }, [open, onCancel, busy]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => !busy && onCancel?.()}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/12 bg-[#121218] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-white">{title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="ui-press rounded-xl border border-white/12 bg-[#1a1a22] px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="ui-press rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60"
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

