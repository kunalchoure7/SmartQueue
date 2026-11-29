import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Bell, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { MOTION_EASE } from './MotionPrimitives.tsx';

export interface ToastItem {
  id: string;
  variant: 'success' | 'error' | 'info' | 'alert';
  title: string;
  message?: string;
  actionLabel?: string;
  actionPath?: string;
}

export const SkeletonCard: React.FC<{ lines?: number; className?: string }> = ({ lines = 3, className = '' }) => (
  <div className={`ql-glass rounded-2xl p-5 space-y-3 ${className}`} aria-busy="true" aria-label="Loading content">
    <div className="ql-skeleton h-4 w-1/3 rounded-md" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={`ql-skeleton h-3 rounded-md ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`}
      />
    ))}
  </div>
);

export const SkeletonDashboard: React.FC<{ cards?: number }> = ({ cards = 4 }) => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="ql-glass rounded-2xl p-5 space-y-3">
          <div className="ql-skeleton h-3 w-1/2 rounded" />
          <div className="ql-skeleton h-8 w-2/3 rounded" />
          <div className="ql-skeleton h-3 w-3/4 rounded" />
        </div>
      ))}
    </div>
    <div className="grid lg:grid-cols-2 gap-6">
      <SkeletonCard lines={4} />
      <SkeletonCard lines={4} />
    </div>
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="ql-glass rounded-2xl p-5 space-y-3" aria-busy="true" aria-label="Loading table">
    <div className="ql-skeleton h-4 w-1/4 rounded" />
    <div className="space-y-2.5 pt-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid grid-cols-4 gap-3">
          <div className="ql-skeleton h-8 rounded-lg col-span-1" />
          <div className="ql-skeleton h-8 rounded-lg col-span-2" />
          <div className="ql-skeleton h-8 rounded-lg col-span-1" />
        </div>
      ))}
    </div>
  </div>
);

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, actionTo, onAction }) => (
  <div className="ql-glass rounded-2xl p-8 sm:p-10 text-center max-w-xl mx-auto">
    <div className="mx-auto w-12 h-12 rounded-2xl bg-[#246BFD]/15 border border-[#00D9FF]/30 text-[#00D9FF] flex items-center justify-center mb-4">
      {icon}
    </div>
    <h3 className="font-display text-lg font-bold text-[#F2F6FF]">{title}</h3>
    <p className="mt-2 text-sm text-slate-300 leading-relaxed">{description}</p>
    {actionLabel && actionTo && (
      <Link
        to={actionTo}
        className="ql-neon-btn inline-flex items-center justify-center gap-2 mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold"
      >
        {actionLabel}
      </Link>
    )}
    {actionLabel && !actionTo && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="ql-neon-btn inline-flex items-center justify-center gap-2 mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const OnboardingBanner: React.FC<{
  storageKey: string;
  title: string;
  subtitle: string;
  steps: { label: string; detail: string; to?: string }[];
}> = ({ storageKey, title, subtitle, steps }) => {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(storageKey) === 'dismissed';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, 'dismissed');
    } catch {
      // ignore
    }
  };

  return (
    <section
      aria-label="Quick start onboarding guide"
      className="ql-pearl-glass-soft rounded-2xl p-5 sm:p-6 border border-[#00D9FF]/30 relative overflow-hidden"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#246BFD]/25 border border-[#00D9FF]/40 flex items-center justify-center text-[#00D9FF] shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#F2F6FF]">{title}</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="ql-icon-btn shrink-0"
          aria-label="Dismiss quick start guide"
          title="Dismiss guide"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-4 grid sm:grid-cols-3 gap-3">
        {steps.map((s, idx) => (
          <div key={idx} className="rounded-xl bg-[#070B18]/75 border border-white/10 p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00D9FF] uppercase tracking-wider">
                <span className="w-5 h-5 rounded-md bg-[#246BFD]/30 border border-[#00D9FF]/40 flex items-center justify-center text-[11px] font-mono tabular-nums">
                  {idx + 1}
                </span>
                <span>{s.label}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{s.detail}</p>
            </div>
            {s.to && (
              <Link
                to={s.to}
                className="ql-btn-tertiary mt-3 inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg w-fit"
              >
                Open step &rarr;
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export const ToastViewport: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const icon =
            toast.variant === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : toast.variant === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : toast.variant === 'alert' ? (
              <Bell className="w-4 h-4 text-[#00D9FF] shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#67E8F9] shrink-0 mt-0.5" />
            );

          const borderTone =
            toast.variant === 'error'
              ? 'border-rose-400/50'
              : toast.variant === 'success'
                ? 'border-emerald-400/50'
                : 'border-[#00D9FF]/45';

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 24, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.97 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className={`pointer-events-auto ql-glass-strong rounded-xl p-3.5 border ${borderTone} shadow-2xl flex items-start gap-3`}
            >
              {icon}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[#F2F6FF] leading-snug">{toast.title}</div>
                {toast.message && (
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed line-clamp-3">{toast.message}</p>
                )}
                {toast.actionLabel && toast.actionPath && (
                  <Link
                    to={toast.actionPath}
                    onClick={() => onDismiss(toast.id)}
                    className="inline-block mt-1.5 text-xs font-semibold text-[#00D9FF] hover:underline"
                  >
                    {toast.actionLabel} &rarr;
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
