import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  Check,
  Compass,
  LayoutDashboard,
  ListChecks,
  QrCode,
  Radio,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { QueueBooking } from '../shared/types.ts';

export interface JourneyStepDef {
  step: number;
  label: string;
  shortLabel: string;
  to: string;
  icon: React.ReactNode;
}

export const CustomerJourneyStepper: React.FC<{ activeStep: number }> = ({ activeStep }) => {
  const { user, unreadNotificationCount } = useApp();
  const [latestActiveTokenId, setLatestActiveTokenId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    void apiFetch<{ bookings: QueueBooking[] }>('/api/bookings/my')
      .then((res) => {
        if (!mounted) return;
        const active = (res.bookings || []).find((b) => ['serving', 'checked_in', 'waiting'].includes(b.status));
        setLatestActiveTokenId(active ? active.id : null);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user, activeStep]);

  const steps: JourneyStepDef[] = [
    {
      step: 1,
      label: 'Welcome / Dashboard',
      shortLabel: 'Dashboard',
      to: '/customer/dashboard',
      icon: <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      step: 2,
      label: 'Find Organisation',
      shortLabel: 'Organisation',
      to: '/customer/discover',
      icon: <Compass className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      step: 3,
      label: 'Select Service',
      shortLabel: 'Service',
      to: '/customer/book?stage=service',
      icon: <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      step: 4,
      label: 'Join Queue / Book',
      shortLabel: 'Join / Book',
      to: '/customer/book?stage=join',
      icon: <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      step: 5,
      label: 'Generate Token',
      shortLabel: 'Token & QR',
      to: '/customer/tokens',
      icon: <QrCode className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      step: 6,
      label: 'Track Queue',
      shortLabel: 'Track Live',
      to: latestActiveTokenId ? `/customer/track/${latestActiveTokenId}` : '/customer/tokens',
      icon: <Radio className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      step: 7,
      label: 'Notifications',
      shortLabel: 'Alerts',
      to: '/customer/notifications',
      icon: <Bell className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  ];

  const currentStepInfo = steps.find((s) => s.step === activeStep) ?? steps[0];

  return (
    <section
      aria-label="Customer Queue Journey Steps"
      className="mb-6 ql-glass rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 border border-blue-400/20"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-semibold text-cyan-300 tabular-nums">
            Step {currentStepInfo.step} of {steps.length}
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-semibold text-white">{currentStepInfo.label}</span>
        </div>
        <span className="text-[11px] text-slate-400">
          Follow each step or jump directly to any stage
        </span>
      </div>

      <ol className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {steps.map((item) => {
          const isCurrent = item.step === activeStep;
          const isCompleted = item.step < activeStep;
          return (
            <li key={item.step} className="shrink-0 flex-1 min-w-[120px]">
              <Link
                to={item.to}
                aria-current={isCurrent ? 'step' : undefined}
                className={`group flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-r from-[#246BFD]/35 to-[#00D9FF]/18 border-cyan-300/70 text-white shadow-[0_4px_16px_rgba(36,107,253,0.32)] font-semibold'
                    : isCompleted
                      ? 'bg-[#0B1225]/90 border-cyan-400/35 text-cyan-100 hover:border-cyan-300/65 hover:text-white'
                      : 'bg-[#0B1225]/60 border-[#F2F6FF]/12 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] font-bold shrink-0 tabular-nums ${
                    isCurrent
                      ? 'bg-[#00D9FF] text-[#070B18]'
                      : isCompleted
                        ? 'bg-[#246BFD] text-white'
                        : 'bg-[#F2F6FF]/10 text-slate-300 group-hover:text-cyan-300'
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3" aria-hidden="true" /> : item.step}
                </span>
                <span className="truncate flex items-center gap-1.5">
                  <span className="hidden xl:inline text-cyan-300/90">{item.icon}</span>
                  <span className="truncate">{item.shortLabel}</span>
                </span>
                {item.step === 7 && unreadNotificationCount > 0 && (
                  <span className="ml-auto font-mono text-[10px] font-bold text-cyan-300 tabular-nums">
                    {unreadNotificationCount}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
