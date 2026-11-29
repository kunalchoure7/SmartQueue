import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BellRing,
  Brain,
  Calendar,
  Clock,
  Compass,
  Loader2,
  Mic,
  PlusCircle,
  QrCode,
  RefreshCw,
  Sparkles,
  Ticket,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ConfirmDialog } from '../../components/ConfirmDialog.tsx';
import { HolographicCard3D } from '../../components/FuturisticVisuals.tsx';
import { AnimatedMetricValue, CountUpStat, MOTION_EASE, QrRevealCard } from '../../components/MotionPrimitives.tsx';
import { EmptyState, SkeletonDashboard } from '../../components/UiPolish.tsx';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch, connectQueueSocket } from '../../lib/api.ts';
import type { CrowdPredictionResult, NotificationItem, QueueBooking } from '../../shared/types.ts';
import { CustomerLayout } from './CustomerLayout.tsx';

interface EnrichedBooking extends QueueBooking {
  hasFeedback?: boolean;
  qrDataUrl?: string;
}

interface BranchRec {
  branch: {
    id: string;
    organisationId: string;
    name: string;
    city: string;
    locality: string;
  };
  organisationName: string;
  organisationCategory: string;
  crowd: CrowdPredictionResult;
  distanceKm: number | null;
  recommendationReason: string;
}

const SLOTS = ['09:00 – 10:00', '10:00 – 11:00', '11:00 – 12:00', '14:00 – 15:00', '15:00 – 16:00', '16:00 – 17:00'];

export const CustomerDashboardPage: React.FC = () => {
  const { user, browserNotifPermission, requestBrowserNotifications, pushToast, refreshUnreadCount } = useApp();
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [familyCount, setFamilyCount] = useState(0);
  const [recommendations, setRecommendations] = useState<BranchRec[]>([]);
  const [loading, setLoading] = useState(true);

  const [qrModalBooking, setQrModalBooking] = useState<EnrichedBooking | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<EnrichedBooking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rescheduleSlot, setRescheduleSlot] = useState(SLOTS[1]);
  const [cancelTarget, setCancelTarget] = useState<EnrichedBooking | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [b, n, f, r] = await Promise.all([
        apiFetch<{ bookings: EnrichedBooking[] }>('/api/bookings/my'),
        apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
        apiFetch<{ members: unknown[] }>('/api/family'),
        apiFetch<{ recommendations: BranchRec[] }>('/api/recommendations'),
      ]);
      setBookings(b.bookings || []);
      setNotifications(n.notifications || []);
      setFamilyCount(f.members?.length || 0);
      setRecommendations((r.recommendations || []).slice(0, 3));
    } catch {
      // keep existing state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // Real-time refresh whenever user receives a queue notification or branch updates
  useEffect(() => {
    if (!user) return;
    const firstActiveBranchId = bookings.find((b) => ['waiting', 'checked_in', 'serving'].includes(b.status))?.branchId;
    const disconnect = connectQueueSocket(
      { userId: user.id, branchId: firstActiveBranchId },
      (ev) => {
        if (ev.event === 'queue:updated' || ev.event === 'notification:new') {
          void loadDashboard();
        }
      }
    );
    return () => disconnect();
  }, [user, bookings.length, loadDashboard]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      await apiFetch(`/api/bookings/${encodeURIComponent(cancelTarget.id)}/cancel`, { method: 'POST' });
      pushToast({
        variant: 'success',
        title: `Token ${cancelTarget.tokenNumber} Cancelled`,
        message: 'Your queue position has been released.',
      });
      setCancelTarget(null);
      await loadDashboard();
      void refreshUnreadCount();
    } catch (err: unknown) {
      pushToast({
        variant: 'error',
        title: 'Cancellation Failed',
        message: err instanceof Error ? err.message : 'Unable to cancel token.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setActionBusy(true);
    try {
      await apiFetch(`/api/bookings/${encodeURIComponent(rescheduleTarget.id)}/reschedule`, {
        method: 'POST',
        body: { bookingDate: rescheduleDate, timeSlot: rescheduleSlot },
      });
      pushToast({
        variant: 'success',
        title: `Token ${rescheduleTarget.tokenNumber} Rescheduled`,
        message: `Moved to ${rescheduleDate} (${rescheduleSlot}).`,
      });
      setRescheduleTarget(null);
      await loadDashboard();
      void refreshUnreadCount();
    } catch (err: unknown) {
      pushToast({
        variant: 'error',
        title: 'Reschedule Failed',
        message: err instanceof Error ? err.message : 'Unable to reschedule slot.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const activeTokens = bookings.filter((b) => ['waiting', 'checked_in', 'serving'].includes(b.status));
  const completedTokens = bookings.filter((b) => b.status === 'completed');
  const recentHistory = bookings.filter((b) => !['waiting', 'checked_in', 'serving'].includes(b.status)).slice(0, 4);
  const unreadNotifs = notifications.filter((n) => !n.read);

  return (
    <CustomerLayout activeStep={1}>
      <div className="space-y-7">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Step 1 of 7 · Welcome / Dashboard
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Find an organisation, select a service, generate your QR token, and track your live queue position in one guided flow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold"
              aria-label="Refresh live dashboard"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-300" />
              Sync
            </button>
            <Link
              to="/customer/book?voice=1"
              className="ql-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
            >
              <Mic className="w-4 h-4 text-cyan-300" />
              Voice Booking
            </Link>
            <Link
              to="/customer/discover"
              className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              Find Organisation
            </Link>
          </div>
        </div>

        {/* Guided Next-Step Action Panel */}
        <div className="ql-glass-strong ql-hover-lift rounded-2xl border border-cyan-400/30 p-5 sm:p-6">
          {activeTokens.length === 0 ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-300">
                  Ready for Your Next Visit
                </p>
                <h2 className="text-lg font-display font-bold text-white">
                  Start at Step 2 — Choose an Approved Organisation
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  Browse hospitals, banks, clinics, and civic centres near you, pick your service, join the live queue or book an appointment, and receive an instant signed QR token.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/customer/discover"
                  className="ql-neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                >
                  Step 2: Find Organisation
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/customer/book?stage=service"
                  className="ql-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                >
                  <PlusCircle className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  Step 3: Select Service
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-300">
                  Active Queue In Progress · Token {activeTokens[0].tokenNumber}
                </p>
                <h2 className="text-lg font-display font-bold text-white">
                  {activeTokens[0].organisationName} — {activeTokens[0].serviceName}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  {activeTokens[0].status === 'serving'
                    ? `Proceed to ${activeTokens[0].counterName} now.`
                    : `Position #${activeTokens[0].queuePosition} · Est. ${activeTokens[0].estimatedWaitMinutes} min wait at ${activeTokens[0].counterName}.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQrModalBooking(activeTokens[0])}
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  Step 5: QR Pass
                </button>
                <Link
                  to={`/customer/track/${activeTokens[0].id}`}
                  className="ql-neon-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  Step 6: Track Queue
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/customer/notifications"
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                >
                  <Bell className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  Step 7: Alerts{unreadNotifs.length > 0 ? ` (${unreadNotifs.length})` : ''}
                </Link>
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <SkeletonDashboard cards={4} />
        ) : (
          <>
            {/* Metrics Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <HolographicCard3D variant="pearl" className="p-5">
                <div className="flex items-center justify-between text-slate-700">
                  <span className="text-xs font-semibold">Active Tokens</span>
                  <Ticket className="w-4 h-4 text-[#246BFD]" />
                </div>
                <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-[#0B1225]">
                  <CountUpStat value={activeTokens.length} />
                </p>
                <Link to="/customer/tokens" className="ql-btn-tertiary-pearl mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold">
                  View live queue &rarr;
                </Link>
              </HolographicCard3D>

              <HolographicCard3D delay={0.07} className="p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">Completed Visits</span>
                  <Clock className="w-4 h-4 text-blue-300" />
                </div>
                <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-white">
                  <CountUpStat value={completedTokens.length} />
                </p>
                <Link to="/customer/history" className="ql-btn-tertiary mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold">
                  History &amp; receipts &rarr;
                </Link>
              </HolographicCard3D>

              <HolographicCard3D delay={0.14} className="p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">Unread Alerts</span>
                  <Bell className="w-4 h-4 text-violet-300" />
                </div>
                <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-white">
                  <CountUpStat value={unreadNotifs.length} />
                </p>
                <Link
                  to="/customer/notifications"
                  className="ql-btn-tertiary mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold"
                >
                  Notification centre &rarr;
                </Link>
              </HolographicCard3D>

              <HolographicCard3D delay={0.21} className="p-5">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium">Family Profiles</span>
                  <Users className="w-4 h-4 text-cyan-300" />
                </div>
                <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-white">
                  <CountUpStat value={familyCount} />
                </p>
                <Link to="/customer/family" className="ql-btn-tertiary mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold">
                  Manage family &rarr;
                </Link>
              </HolographicCard3D>
            </div>

            {/* Active Tokens + Notification Centre */}
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="ql-glass rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-display font-bold text-white">Live Active Queue Tokens</h2>
                    <Link to="/customer/tokens" className="ql-btn-tertiary px-2 py-1 rounded-md text-xs font-semibold">
                      View all
                    </Link>
                  </div>

                  {activeTokens.length === 0 ? (
                    <EmptyState
                      icon={<Ticket className="w-6 h-6" />}
                      title="No active queue tokens right now"
                      description="Choose an approved hospital, bank, clinic, or civic office in your region to generate an atomic QR queue token."
                      actionLabel="Book Digital Token"
                      actionTo="/customer/book"
                    />
                  ) : (
                    <div className="space-y-4">
                      {activeTokens.map((tok) => {
                        const ahead = tok.customersAhead ?? Math.max(0, tok.queuePosition - 1);
                        const isEditable = ['waiting', 'checked_in'].includes(tok.status);
                        return (
                          <div
                            key={tok.id}
                            className="rounded-2xl bg-[#0B1225]/90 border border-blue-400/25 p-5 space-y-4 ql-hover-lift"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-2xl font-display font-extrabold font-mono tabular-nums text-cyan-300">
                                    {tok.tokenNumber}
                                  </span>
                                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-300">
                                    · {tok.status.replace('_', ' ')}
                                  </span>
                                  {tok.isSeniorPriority && (
                                    <span className="text-xs font-semibold text-amber-300">· Senior Priority</span>
                                  )}
                                </div>
                                <p className="text-sm font-semibold text-white mt-1 truncate">
                                  {tok.organisationName} — {tok.branchName}
                                </p>
                                <p className="text-xs text-slate-300 mt-0.5">
                                  {tok.serviceName} · Assigned: <strong className="text-white">{tok.counterName}</strong> · {tok.bookingDate} ({tok.timeSlot})
                                </p>
                              </div>

                              <div className="grid grid-cols-3 gap-2 shrink-0">
                                <div className="rounded-xl bg-[#070B18]/85 border border-cyan-400/30 px-3 py-2 text-center">
                                  <div className="text-[10px] uppercase text-slate-400">Position</div>
                                  <div className="font-mono font-bold text-base tabular-nums text-cyan-300">
                                    <AnimatedMetricValue value={tok.status === 'serving' ? 'NOW' : `#${tok.queuePosition}`} />
                                  </div>
                                </div>
                                <div className="rounded-xl bg-[#070B18]/85 border border-white/10 px-3 py-2 text-center">
                                  <div className="text-[10px] uppercase text-slate-400">Ahead</div>
                                  <div className="font-mono font-bold text-base tabular-nums text-white">
                                    <AnimatedMetricValue value={tok.status === 'serving' ? 0 : ahead} />
                                  </div>
                                </div>
                                <div className="rounded-xl bg-[#070B18]/85 border border-white/10 px-3 py-2 text-center">
                                  <div className="text-[10px] uppercase text-slate-400">AI Est.</div>
                                  <div className="font-mono font-bold text-base tabular-nums text-white">
                                    <AnimatedMetricValue value={tok.status === 'serving' ? '0m' : `${tok.estimatedWaitMinutes}m`} />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* AI Wait-Time Prediction Breakdown */}
                            {tok.waitPrediction && tok.status !== 'serving' && (
                              <div className="rounded-xl bg-[#070B18]/75 border border-cyan-400/20 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-slate-300">
                                <Brain className="w-4 h-4 text-[#00D9FF] shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <span className="font-semibold text-[#F2F6FF]">AI Wait Prediction</span>{' '}
                                  <span className="text-cyan-300 font-mono text-[11px] uppercase">
                                    ({tok.waitPrediction.confidence} confidence)
                                  </span>
                                  <p className="text-slate-300 mt-0.5">{tok.waitPrediction.factorsSummary}</p>
                                </div>
                              </div>
                            )}

                            {/* Action Row: QR Check-in, Track Live, Reschedule, Cancel */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                              <div className="flex flex-wrap items-center gap-2">
                                {tok.qrDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setQrModalBooking(tok)}
                                    className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                                  >
                                    <QrCode className="w-3.5 h-3.5 text-cyan-300" />
                                    QR Pass
                                  </button>
                                )}
                                {isEditable && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRescheduleTarget(tok);
                                        setRescheduleDate(tok.bookingDate);
                                        setRescheduleSlot(SLOTS.includes(tok.timeSlot) ? tok.timeSlot : SLOTS[1]);
                                      }}
                                      className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                                    >
                                      <Calendar className="w-3.5 h-3.5 text-cyan-300" />
                                      Reschedule
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCancelTarget(tok)}
                                      className="ql-btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      Cancel
                                    </button>
                                  </>
                                )}
                              </div>
                              <Link
                                to={`/customer/track/${tok.id}`}
                                className="ql-neon-btn inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
                              >
                                Track Live
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Booking History Strip */}
                <div className="ql-glass rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-display font-bold text-white">Recent Booking History</h2>
                    <Link to="/customer/history" className="ql-btn-tertiary px-2 py-1 rounded-md text-xs font-semibold">
                      Full history &amp; receipts &rarr;
                    </Link>
                  </div>
                  {recentHistory.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Completed, cancelled, and past bookings will appear here along with feedback links and receipts.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/10">
                      {recentHistory.map((h) => (
                        <div key={h.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <span className="font-mono font-bold text-cyan-300">{h.tokenNumber}</span>{' '}
                            <span className="text-white font-semibold">{h.organisationName}</span>
                            <span className="text-slate-400"> · {h.serviceName} · {h.bookingDate}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="capitalize font-semibold text-slate-300">{h.status}</span>
                            {h.status === 'completed' && !h.hasFeedback && (
                              <Link
                                to="/customer/feedback"
                                className="ql-btn-secondary px-2.5 py-1 rounded-lg font-semibold"
                              >
                                Rate Visit
                              </Link>
                            )}
                            <Link
                              to={`/customer/book?orgId=${h.organisationId}&branchId=${h.branchId}`}
                              className="ql-btn-tertiary px-2 py-1 rounded-lg font-semibold"
                            >
                              Rebook
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Notification Centre & Faster Branch Suggestions */}
              <div className="space-y-6">
                <div className="ql-glass ql-hover-lift rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <BellRing className="w-4 h-4 text-[#00D9FF]" />
                      Notification Centre
                    </h2>
                    <Link to="/customer/notifications" className="ql-btn-tertiary px-2 py-1 rounded-md text-xs font-semibold">
                      Manage
                    </Link>
                  </div>

                  {browserNotifPermission !== 'granted' && browserNotifPermission !== 'unsupported' && (
                    <div className="rounded-xl bg-[#246BFD]/15 border border-[#00D9FF]/35 p-3 text-xs space-y-2">
                      <p className="text-slate-200 leading-relaxed">
                        Enable browser alerts to get notified instantly when only 3 customers remain ahead or a counter is assigned.
                      </p>
                      <button
                        type="button"
                        onClick={() => void requestBrowserNotifications()}
                        className="ql-neon-btn w-full py-1.5 rounded-lg text-xs font-semibold"
                      >
                        Enable Browser Notifications
                      </button>
                    </div>
                  )}

                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400">No alerts yet. Queue updates will appear here automatically.</p>
                  ) : (
                    <div className="space-y-3">
                      {notifications.slice(0, 5).map((n) => (
                        <div
                          key={n.id}
                          className={`pb-2.5 border-b border-blue-400/15 last:border-0 last:pb-0 ${!n.read ? 'pl-2.5 border-l-2 border-l-[#00D9FF]' : ''}`}
                        >
                          <p className="text-xs font-semibold text-white">{n.title}</p>
                          <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-1">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="ql-pearl-glass rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-[#246BFD]" />
                    <h2 className="text-sm font-display font-bold text-[#0B1225]">Faster Branch Suggestions</h2>
                  </div>
                  {recommendations.length === 0 ? (
                    <p className="text-xs text-slate-600">No active branches available for comparison right now.</p>
                  ) : (
                    <div className="space-y-3">
                      {recommendations.map((rec) => (
                        <div key={rec.branch.id} className="pb-3 border-b border-[#0B1225]/12 last:border-0 last:pb-0">
                          <p className="text-xs font-bold text-[#0B1225]">{rec.organisationName}</p>
                          <p className="text-xs text-slate-700">
                            {rec.branch.name} · {rec.branch.city}
                          </p>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                            <span>
                              {rec.crowd.label} ·{' '}
                              <span className="font-mono font-semibold tabular-nums text-[#0B1225]">
                                {rec.crowd.waitingCount} waiting
                              </span>
                            </span>
                            <Link
                              to={`/customer/book?orgId=${rec.branch.organisationId}&branchId=${rec.branch.id}`}
                              className="ql-btn-secondary-pearl px-2.5 py-1 rounded-md text-[11px] font-semibold"
                            >
                              Book &rarr;
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <Link
                    to="/customer/discover"
                    className="ql-btn-tertiary-pearl mt-3 inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 -ml-2 rounded-md"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Explore all organisations
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Inline QR Check-in Pass Modal */}
      <AnimatePresence>
        {qrModalBooking && (
          <motion.div
            key="qr-pass-modal"
            role="dialog"
            aria-modal="true"
            aria-label="QR Check-in Pass"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.26, ease: MOTION_EASE }}
              className="ql-glass-strong rounded-3xl max-w-sm w-full p-6 text-center space-y-4 border border-cyan-400/40 relative"
            >
              <button
                type="button"
                onClick={() => setQrModalBooking(null)}
                className="ql-icon-btn absolute top-4 right-4"
                aria-label="Close QR pass"
              >
                <X className="w-4 h-4" />
              </button>
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-cyan-300">Signed Reception QR Pass</p>
                <h3 className="mt-1 text-3xl font-display font-extrabold font-mono tabular-nums text-white">
                  {qrModalBooking.tokenNumber}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  {qrModalBooking.organisationName} — {qrModalBooking.branchName}
                </p>
              </div>
              {qrModalBooking.qrDataUrl && (
                <QrRevealCard className="mx-auto bg-[#F2F6FF] p-4 rounded-2xl inline-block shadow-[0_0_24px_rgba(0,217,255,0.25)]">
                  <img
                    src={qrModalBooking.qrDataUrl}
                    alt={`QR Check-in Code for ${qrModalBooking.tokenNumber}`}
                    className="w-48 h-48"
                  />
                  <p className="mt-2 font-mono font-bold text-xs text-[#0B1225]">{qrModalBooking.bookingCode}</p>
                </QrRevealCard>
              )}
              <p className="text-xs text-slate-300">
                Assigned Counter: <strong className="text-white">{qrModalBooking.counterName}</strong>
              </p>
              <div className="flex gap-2 justify-center">
                <Link
                  to={`/customer/track/${qrModalBooking.id}`}
                  onClick={() => setQrModalBooking(null)}
                  className="ql-neon-btn px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  Open Full Live Tracker
                </Link>
                <button
                  type="button"
                  onClick={() => setQrModalBooking(null)}
                  className="ql-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline Reschedule Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reschedule Booking"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveReschedule}
            className="ql-glass-strong rounded-2xl max-w-md w-full p-6 space-y-4 border border-cyan-400/35"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                Reschedule {rescheduleTarget.tokenNumber}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="ql-icon-btn"
                aria-label="Close reschedule dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              {rescheduleTarget.organisationName} — {rescheduleTarget.branchName} ({rescheduleTarget.serviceName})
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Date</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg ql-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Time Slot</label>
                <select
                  value={rescheduleSlot}
                  onChange={(e) => setRescheduleSlot(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg ql-input"
                >
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="ql-btn-secondary px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
              >
                {actionBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save New Slot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Queue Token?"
        description={
          cancelTarget
            ? `Cancel token ${cancelTarget.tokenNumber} for ${cancelTarget.serviceName} at ${cancelTarget.branchName}? Your queue position will be released immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Token"
        cancelLabel="Keep Token"
        variant="danger"
        loading={actionBusy}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </CustomerLayout>
  );
};
