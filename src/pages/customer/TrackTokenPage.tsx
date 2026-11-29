import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Megaphone,
  Monitor,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog.tsx';
import { QueueProgress3DBar } from '../../components/FuturisticVisuals.tsx';
import { AnimatedMetricValue, QrRevealCard } from '../../components/MotionPrimitives.tsx';
import { SkeletonCard } from '../../components/UiPolish.tsx';
import { apiFetch, connectQueueSocket } from '../../lib/api.ts';
import type { CrowdPredictionResult, QueueBooking } from '../../shared/types.ts';
import { CustomerLayout } from './CustomerLayout.tsx';

interface TrackingPayload {
  booking: QueueBooking;
  qrDataUrl: string;
  nowServing: string | null;
  counterStatus: string;
  nextTokens: { tokenNumber: string; serviceName: string; counterName: string; isSeniorPriority: boolean }[];
  crowd: CrowdPredictionResult;
  branchAnnouncement: string;
  lastUpdatedAt: string;
}

const SLOTS = ['09:00 – 10:00', '10:00 – 11:00', '11:00 – 12:00', '14:00 – 15:00', '15:00 – 16:00', '16:00 – 17:00'];

export const TrackTokenPage: React.FC = () => {
  const { tokenId } = useParams<{ tokenId: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<TrackingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const [showReschedule, setShowReschedule] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newSlot, setNewSlot] = useState(SLOTS[1]);

  const fetchTracking = useCallback(async () => {
    if (!tokenId) return;
    try {
      const res = await apiFetch<TrackingPayload>(`/api/bookings/${encodeURIComponent(tokenId)}`);
      setData(res);
      setNewDate(res.booking.bookingDate);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load token tracking.');
    } finally {
      setLoading(false);
    }
  }, [tokenId]);

  useEffect(() => {
    void fetchTracking();
    if (!tokenId) return;

    const disconnect = connectQueueSocket({ tokenId }, () => {
      void fetchTracking();
    });

    const poll = window.setInterval(() => {
      void fetchTracking();
    }, 8_000);

    return () => {
      disconnect();
      window.clearInterval(poll);
    };
  }, [tokenId, fetchTracking]);

  const handleCancel = async () => {
    if (!tokenId) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/bookings/${encodeURIComponent(tokenId)}/cancel`, { method: 'POST' });
      setConfirmCancelOpen(false);
      setActionMsg('Your token has been cancelled and the queue has been updated.');
      await fetchTracking();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not cancel booking.');
    } finally {
      setBusy(false);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenId) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/bookings/${encodeURIComponent(tokenId)}/reschedule`, {
        method: 'POST',
        body: { bookingDate: newDate, timeSlot: newSlot },
      });
      setShowReschedule(false);
      setActionMsg(`Rescheduled to ${newDate} (${newSlot}).`);
      await fetchTracking();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not reschedule booking.');
    } finally {
      setBusy(false);
    }
  };

  const b = data?.booking;
  const isActionable = b && ['waiting', 'checked_in'].includes(b.status);

  return (
    <CustomerLayout activeStep={6}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/customer/tokens"
              className="ql-btn-tertiary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Step 5: Tokens &amp; QR
            </Link>
            <span className="text-xs font-mono font-semibold text-cyan-300">
              Step 6 of 7 · Live Queue Tracker
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/customer/notifications"
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            >
              <Bell className="w-3.5 h-3.5 text-cyan-300" />
              Step 7: Turn Alerts
            </Link>
            {b && (
              <Link
                to={`/live-board/${b.branchId}`}
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
              >
                <Monitor className="w-3.5 h-3.5 text-cyan-300" />
                Branch Reception Display
              </Link>
            )}
            <button
              type="button"
              onClick={() => void fetchTracking()}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-300" />
              Refresh
            </button>
          </div>
        </div>

        {loading && !data ? (
          <SkeletonCard lines={5} />
        ) : error && !data ? (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-6 text-sm text-rose-200">{error}</div>
        ) : data && b ? (
          <>
            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}
            {actionMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-4 py-3 text-xs text-cyan-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {actionMsg}
              </div>
            )}

            {/* Main Holographic Live Token Pass */}
            <div className="ql-glass-strong rounded-3xl border-cyan-400/35 p-6 sm:p-8 space-y-6 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#246BFD]/20 blur-3xl"
              />
              <div className="grid lg:grid-cols-3 gap-6 items-center relative z-10">
                <div className="lg:col-span-2 space-y-3">
                  <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
                    {b.organisationName} · {b.branchName}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-4">
                    <h1 className="text-4xl sm:text-5xl font-display font-extrabold font-mono tabular-nums text-white">
                      {b.tokenNumber}
                    </h1>
                    <span className="text-sm font-mono font-semibold uppercase tracking-wider text-cyan-200">
                      Status: {b.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300">
                    {b.serviceName} · {b.counterName} · For {b.beneficiaryName} ({b.beneficiaryRelation})
                  </p>

                  <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 max-w-xl">
                    <div className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-2.5 sm:p-3.5">
                      <p className="text-[11px] text-slate-400">Now Serving</p>
                      <p className="mt-1 text-base sm:text-lg font-mono font-bold tabular-nums text-white truncate">
                        <AnimatedMetricValue value={data.nowServing || '—'} />
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1225]/90 border border-cyan-400/30 p-2.5 sm:p-3.5">
                      <p className="text-[11px] text-slate-400">Your Position</p>
                      <p className="mt-1 text-base sm:text-lg font-mono font-bold tabular-nums text-cyan-300">
                        <AnimatedMetricValue
                          value={b.status === 'serving' ? 'NOW' : b.queuePosition > 0 ? `#${b.queuePosition}` : '—'}
                        />
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-2.5 sm:p-3.5">
                      <p className="text-[11px] text-slate-400">Ahead of You</p>
                      <p className="mt-1 text-base sm:text-lg font-mono font-bold tabular-nums text-white">
                        <AnimatedMetricValue
                          value={b.status === 'serving' ? '0' : b.customersAhead ?? Math.max(0, b.queuePosition - 1)}
                        />
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-2.5 sm:p-3.5">
                      <p className="text-[11px] text-slate-400">AI Est. Wait</p>
                      <p className="mt-1 text-base sm:text-lg font-mono font-bold tabular-nums text-white">
                        <AnimatedMetricValue
                          value={b.status === 'serving' ? '0m' : `${b.estimatedWaitMinutes}m`}
                        />
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pearl White Quiet-Zone QR Pass */}
                <QrRevealCard className="flex flex-col items-center bg-[#F2F6FF] text-[#0B1225] border border-white/80 rounded-2xl p-4 shadow-[0_0_28px_rgba(0,217,255,0.22)]">
                  <img
                    src={data.qrDataUrl}
                    alt={`QR Check-in Code for ${b.tokenNumber}`}
                    className="w-40 h-40 rounded-lg"
                  />
                  <p className="mt-2 text-xs font-mono font-bold text-[#0B1225]">{b.bookingCode}</p>
                  <p className="text-[11px] text-slate-600 text-center mt-0.5">
                    Show this signed QR code at reception for instant verification
                  </p>
                </QrRevealCard>
              </div>

              <div className="pt-4 border-t border-blue-400/15 relative z-10">
                <QueueProgress3DBar status={b.status} position={b.queuePosition} />
              </div>
            </div>

            {/* AI Smart Waiting-Time Prediction Breakdown */}
            {b.waitPrediction && (
              <div className="ql-glass rounded-2xl p-5 border border-cyan-400/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-cyan-300">
                    <Brain className="w-4 h-4" />
                    AI Smart Waiting-Time Prediction Engine
                  </div>
                  <span className="text-xs font-mono text-slate-300 capitalize">
                    Confidence: <strong className="text-cyan-300">{b.waitPrediction.confidence}</strong>
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{b.waitPrediction.factorsSummary}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                  <div className="rounded-xl bg-[#070B18]/75 border border-white/10 p-3">
                    <span className="text-slate-400 block text-[10px] uppercase">Active Counters</span>
                    <strong className="text-white text-sm">
                      {b.waitPrediction.activeCounters}/{b.waitPrediction.totalCounters}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#070B18]/75 border border-white/10 p-3">
                    <span className="text-slate-400 block text-[10px] uppercase">Avg Service Time</span>
                    <strong className="text-white text-sm">{b.waitPrediction.avgServiceMinutes} min</strong>
                  </div>
                  <div className="rounded-xl bg-[#070B18]/75 border border-white/10 p-3">
                    <span className="text-slate-400 block text-[10px] uppercase">Historical Samples</span>
                    <strong className="text-white text-sm">{b.waitPrediction.historicalSamples} visits</strong>
                  </div>
                  <div className="rounded-xl bg-[#070B18]/75 border border-white/10 p-3">
                    <span className="text-slate-400 block text-[10px] uppercase">Availability</span>
                    <strong className="text-cyan-300 text-sm">
                      {Math.round(b.waitPrediction.counterAvailabilityRatio * 100)}%
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {data.branchAnnouncement && (
              <div className="rounded-xl bg-blue-500/15 border border-cyan-400/30 px-4 py-3.5 flex items-center gap-3 text-xs text-cyan-100">
                <Megaphone className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>{data.branchAnnouncement}</span>
              </div>
            )}

            {/* Details & Controls */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="ql-pearl-glass rounded-2xl p-6 space-y-3 text-xs">
                <h2 className="text-sm font-display font-bold text-[#0B1225]">Queue Insights &amp; Schedule</h2>
                <p className="text-slate-700 leading-relaxed">{data.crowd.explanation}</p>
                <div className="pt-2 space-y-2 border-t border-[#0B1225]/12">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Scheduled Date &amp; Slot</span>
                    <span className="font-semibold text-[#0B1225]">
                      {b.bookingDate} · {b.timeSlot}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Counter Status</span>
                    <span className="font-semibold capitalize text-[#1D4ED8]">{data.counterStatus}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Priority Tier</span>
                    <span className="font-semibold text-[#0B1225]">
                      {b.isSeniorPriority ? 'Senior Citizen Priority' : 'Standard'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Last Synced</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {new Date(data.lastUpdatedAt).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ql-glass rounded-2xl p-6 space-y-4">
                <h2 className="text-sm font-display font-bold text-white">Manage This Booking</h2>

                {isActionable ? (
                  <>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setShowReschedule((v) => !v)}
                        className="ql-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                      >
                        <Calendar className="w-4 h-4 text-cyan-300" />
                        Reschedule Slot
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmCancelOpen(true)}
                        className="ql-btn-danger inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel Token
                      </button>
                    </div>

                    {showReschedule && (
                      <form onSubmit={handleReschedule} className="pt-3 border-t border-blue-400/15 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="date"
                            required
                            min={new Date().toISOString().slice(0, 10)}
                            value={newDate}
                            onChange={(e) => setNewDate(e.target.value)}
                            className="px-3 py-2 text-xs rounded-lg ql-input"
                          />
                          <select
                            value={newSlot}
                            onChange={(e) => setNewSlot(e.target.value)}
                            className="px-3 py-2 text-xs rounded-lg ql-input"
                          >
                            {SLOTS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="submit"
                          disabled={busy}
                          className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold"
                        >
                          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Save New Slot
                        </button>
                      </form>
                    )}
                  </>
                ) : b.status === 'completed' ? (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-300">
                      This visit is complete. Share your wait-time and counter experience to help improve service.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/customer/feedback')}
                      className="ql-neon-btn px-4 py-2 rounded-lg text-xs font-semibold"
                    >
                      Submit Visit Feedback
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-300">
                    This token is currently marked as <strong className="text-white">{b.status}</strong>. You may book a fresh token anytime.
                  </p>
                )}

                {b.auditTrail.length > 0 && (
                  <div className="pt-3 border-t border-blue-400/15">
                    <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-300/80 mb-2">
                      Token Activity Timeline
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {b.auditTrail.slice(-5).map((ev, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Clock className="w-3.5 h-3.5 text-cyan-300/75 shrink-0 mt-0.5" />
                          <span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {new Date(ev.at).toLocaleTimeString()}
                            </span>{' '}
                            — {ev.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirmCancelOpen}
        title="Cancel Queue Token?"
        description={
          b
            ? `Cancel token ${b.tokenNumber} for ${b.serviceName} at ${b.branchName}? Your current queue position will be released immediately.`
            : 'Cancel this queue token and release your position?'
        }
        confirmLabel="Yes, Cancel Token"
        cancelLabel="Keep Token"
        variant="danger"
        loading={busy}
        onConfirm={handleCancel}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </CustomerLayout>
  );
};
