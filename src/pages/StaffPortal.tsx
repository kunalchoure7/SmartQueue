import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Accessibility,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Flame,
  LayoutDashboard,
  Loader2,
  Megaphone,
  Monitor,
  PauseCircle,
  PlayCircle,
  QrCode,
  RefreshCw,
  RotateCcw,
  Sparkles,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { DashboardShell, type SidebarLink } from '../components/DashboardShell.tsx';
import { LiveHeatmapPanel } from '../components/LiveHeatmapPanel.tsx';
import { SkeletonDashboard } from '../components/UiPolish.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch, connectQueueSocket } from '../lib/api.ts';
import type {
  BranchHeatmapData,
  BranchItem,
  CounterAllocationSuggestion,
  CounterItem,
  OrganisationItem,
  QueueBooking,
  ServiceItem,
} from '../shared/types.ts';

const STAFF_LINKS: SidebarLink[] = [
  { label: 'Counter Overview', to: '/staff/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Live Queue Control', to: '/staff/queue', icon: <ClipboardList className="w-4 h-4" /> },
  { label: 'QR Check-in & Verify', to: '/staff/qr-checkin', icon: <QrCode className="w-4 h-4" /> },
];

interface StaffWorkspace {
  organisation?: OrganisationItem;
  branches: BranchItem[];
  branch: BranchItem | null;
  counters: CounterItem[];
  waitingQueue: QueueBooking[];
  servingTokens: QueueBooking[];
  history: QueueBooking[];
  services: ServiceItem[];
  heatmap?: BranchHeatmapData | null;
  counterSuggestions?: CounterAllocationSuggestion[];
}

export const StaffPortalPage: React.FC<{ section: 'dashboard' | 'queue' | 'qr' }> = ({ section }) => {
  const { user, pushToast } = useApp();
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [workspace, setWorkspace] = useState<StaffWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Walk-in registration form
  const [walkInName, setWalkInName] = useState('');
  const [walkInServiceId, setWalkInServiceId] = useState('');
  const [walkInSenior, setWalkInSenior] = useState(false);

  // Delay broadcast & live heatmap toggle
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [delayMinutes, setDelayMinutes] = useState(15);
  const [delayMessage, setDelayMessage] = useState('');

  // QR check-in state
  const [qrInput, setQrInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [verifiedToken, setVerifiedToken] = useState<QueueBooking | null>(null);
  const [noShowCandidate, setNoShowCandidate] = useState<QueueBooking | null>(null);

  const loadWorkspace = useCallback(async (branchId?: string) => {
    try {
      const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      const data = await apiFetch<StaffWorkspace>(`/api/staff/workspace${qs}`);
      setWorkspace(data);
      if (data.branch && !branchId) {
        setSelectedBranchId(data.branch.id);
      }
      if (data.services.length > 0) {
        setWalkInServiceId((prev) => (prev && data.services.some((s) => s.id === prev) ? prev : data.services[0].id));
      }
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load staff workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace(selectedBranchId || undefined);
  }, [selectedBranchId, loadWorkspace]);

  useEffect(() => {
    if (!workspace?.branch?.id) return;
    const bid = workspace.branch.id;
    const disconnect = connectQueueSocket({ branchId: bid }, () => {
      void loadWorkspace(bid);
    });
    return disconnect;
  }, [workspace?.branch?.id, loadWorkspace]);

  const handleCallNext = async (counterId: string) => {
    if (!workspace?.branch) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch<{ message: string }>('/api/staff/queue/call-next', {
        method: 'POST',
        body: { branchId: workspace.branch.id, counterId },
      });
      setNotice(res.message);
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to call next token.');
    } finally {
      setBusy(false);
    }
  };

  const handleTokenStatus = async (
    bookingId: string,
    payload: { status?: 'serving' | 'completed' | 'missed' | 'waiting'; verifySenior?: boolean }
  ) => {
    if (!workspace?.branch) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/staff/queue/${encodeURIComponent(bookingId)}/status`, {
        method: 'POST',
        body: payload,
      });
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update token status.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCounter = async (counterId: string, currentStatus: CounterItem['status']) => {
    if (!workspace?.branch) return;
    setBusy(true);
    try {
      await apiFetch(`/api/staff/counter/${encodeURIComponent(counterId)}/toggle`, {
        method: 'POST',
        body: { status: currentStatus === 'active' ? 'paused' : 'active' },
      });
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update counter.');
    } finally {
      setBusy(false);
    }
  };

  const handleWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.branch || !walkInServiceId) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ booking: QueueBooking }>('/api/staff/queue/walk-in', {
        method: 'POST',
        body: {
          branchId: workspace.branch.id,
          serviceId: walkInServiceId,
          visitorName: walkInName.trim() || 'Walk-in Visitor',
          isSeniorPriority: walkInSenior,
        },
      });
      setNotice(`Issued walk-in token ${res.booking.tokenNumber} (${res.booking.serviceName}).`);
      setWalkInName('');
      setWalkInSenior(false);
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to issue walk-in token.');
    } finally {
      setBusy(false);
    }
  };

  const handleQrVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setVerifiedToken(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ valid: boolean; booking: QueueBooking; message: string }>('/api/staff/qr-verify', {
        method: 'POST',
        body: {
          qrPayload: qrInput.trim() || undefined,
          bookingCode: codeInput.trim() || undefined,
          branchId: workspace?.branch?.id,
          checkIn: true,
        },
      });
      setVerifiedToken(res.booking);
      setNotice(res.message);
      setQrInput('');
      setCodeInput('');
      if (workspace?.branch) await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'QR verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReassignCounter = async (bookingId: string, counterId: string) => {
    if (!workspace?.branch || !counterId) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ message: string }>(`/api/staff/queue/${encodeURIComponent(bookingId)}/reassign-counter`, {
        method: 'POST',
        body: { counterId, reason: 'Staff smart allocation override' },
      });
      setNotice(res.message);
      pushToast({ variant: 'success', title: 'Counter Updated', message: res.message });
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reassign counter.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequeueMissed = async (bookingId: string) => {
    if (!workspace?.branch) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ message: string }>(`/api/staff/queue/${encodeURIComponent(bookingId)}/requeue-missed`, {
        method: 'POST',
      });
      setNotice(res.message);
      pushToast({ variant: 'success', title: 'Missed Appointment Recalled', message: res.message });
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to recall missed token.');
    } finally {
      setBusy(false);
    }
  };

  const handleBroadcastDelay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.branch) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ notifiedCount: number; announcement: string }>(
        `/api/staff/branch/${encodeURIComponent(workspace.branch.id)}/delay`,
        {
          method: 'POST',
          body: { delayMinutes, message: delayMessage.trim() || undefined },
        }
      );
      const summary = `Delay advisory sent to ${res.notifiedCount} waiting customer(s) and updated on the Live Board.`;
      setNotice(summary);
      pushToast({ variant: 'info', title: 'Delay Notice Broadcasted', message: summary });
      setDelayMessage('');
      await loadWorkspace(workspace.branch.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to broadcast delay notice.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Staff Operator Portal"
      portalSubtitle={workspace?.organisation?.name || user?.fullName || 'Counter Desk'}
      links={STAFF_LINKS}
    >
      <div className="space-y-6 pb-24">
        {/* Top Branch Switcher Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
              {workspace?.organisation?.name || 'Counter Operations'}
            </p>
            <h1 className="text-2xl font-display font-bold text-white">
              {section === 'dashboard'
                ? 'Counter Desk Overview'
                : section === 'queue'
                  ? 'Live Queue & Walk-in Control'
                  : 'QR Verification & Reception Check-in'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {workspace && workspace.branches.length > 0 && (
              <select
                aria-label="Select branch"
                value={workspace.branch?.id || ''}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="ql-input px-3 py-2 text-xs font-semibold rounded-lg"
              >
                {workspace.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            )}
            {workspace?.branch && (
              <Link
                to={`/live-board/${workspace.branch.id}`}
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold"
              >
                <Monitor className="w-3.5 h-3.5 text-cyan-300" />
                Live TV Board
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadWorkspace(workspace?.branch?.id)}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-300" />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-500/12 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
            {error}
          </div>
        )}
        {notice && (
          <div className="flex items-center gap-2 rounded-xl bg-cyan-500/12 border border-cyan-400/35 px-4 py-3 text-xs text-cyan-100">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-300" />
            {notice}
          </div>
        )}

        {loading ? (
          <SkeletonDashboard cards={3} />
        ) : !workspace?.branch ? (
          <div className="ql-glass rounded-2xl p-8 text-center text-sm text-slate-300">
            No branch is currently assigned to your staff account. Ask your Organisation Owner or Platform Admin to
            assign a branch.
          </div>
        ) : section === 'qr' ? (
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={handleQrVerify} className="ql-glass rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-cyan-300" />
                <h2 className="text-base font-display font-bold text-white">Verify Signed QR or Booking Code</h2>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Scan a customer&apos;s digital token QR payload with a USB/camera barcode scanner or enter their booking
                reference / token number manually. Verification validates the HMAC-SHA256 signature and prevents token
                reuse.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Booking Code or Token Number (Manual Lookup)
                </label>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="e.g., QL-XXXXXX or OPD-001"
                  className="ql-input w-full px-3.5 py-2.5 text-sm font-mono rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Or Paste Signed QR JSON Payload
                </label>
                <textarea
                  rows={3}
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder='{"v":1,"bid":"...","qrid":"...","sig":"..."}'
                  className="ql-input w-full px-3.5 py-2.5 text-xs font-mono rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={busy || (!qrInput.trim() && !codeInput.trim())}
                className="ql-neon-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Verify &amp; Check In Visitor
              </button>
            </form>

            <div className="ql-pearl-glass rounded-2xl p-6">
              <h2 className="text-base font-display font-bold text-[#0B1225] mb-3">Verification Result</h2>
              {!verifiedToken ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Verified token details and senior verification controls will appear here after scanning or entering a
                  code.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-emerald-500/12 border border-emerald-600/30 p-4">
                    <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Verified Valid</p>
                    <p className="text-3xl font-display font-extrabold font-mono tabular-nums text-[#0B1225] mt-1">
                      {verifiedToken.tokenNumber}
                    </p>
                    <p className="text-xs text-slate-800 mt-1">
                      Visitor: <strong className="text-[#0B1225]">{verifiedToken.beneficiaryName}</strong> (
                      {verifiedToken.beneficiaryRelation}) · {verifiedToken.serviceName}
                    </p>
                    <p className="text-xs text-slate-700 mt-0.5">
                      Status:{' '}
                      <strong className="capitalize text-[#1D4ED8]">{verifiedToken.status.replace('_', ' ')}</strong> ·{' '}
                      {verifiedToken.counterName}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleTokenStatus(verifiedToken.id, { status: 'serving' })}
                      className="ql-neon-btn px-3.5 py-2 rounded-lg text-xs font-semibold"
                    >
                      Start Serving Now
                    </button>
                    {verifiedToken.isSeniorPriority && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleTokenStatus(verifiedToken.id, { verifySenior: true })}
                        className="px-3.5 py-2 rounded-lg border border-amber-600/35 bg-amber-500/15 text-xs font-semibold text-amber-900 hover:bg-amber-500/25 transition-colors"
                      >
                        Verify Senior ID
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Counters Strip */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {workspace.counters.map((ctr, idx) => (
                <motion.div
                  key={ctr.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  className="ql-glass-strong rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-white">{ctr.name}</h2>
                      <span
                        className={`text-xs font-semibold uppercase tracking-wide ${
                          ctr.status === 'active' ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {ctr.status}
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">Now Serving</p>
                    <p className="text-3xl font-display font-extrabold font-mono tabular-nums text-cyan-300">
                      {ctr.currentTokenNumber || 'Idle'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-sky-400/15">
                    <button
                      type="button"
                      disabled={busy || ctr.status !== 'active'}
                      onClick={() => void handleCallNext(ctr.id)}
                      className="ql-neon-btn flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold"
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Call Next Token
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleCounter(ctr.id, ctr.status)}
                      className="ql-btn-secondary inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold"
                    >
                      {ctr.status === 'active' ? (
                        <PauseCircle className="w-3.5 h-3.5 text-amber-300" />
                      ) : (
                        <PlayCircle className="w-3.5 h-3.5 text-emerald-300" />
                      )}
                      {ctr.status === 'active' ? 'Pause' : 'Resume'}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Active Serving + Waiting Queue + Walk-in Desk */}
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* Currently Serving */}
                {workspace.servingTokens.length > 0 && (
                  <div className="ql-glass rounded-2xl p-5">
                    <h2 className="text-sm font-display font-bold text-white mb-3">
                      Currently Serving ({workspace.servingTokens.length})
                    </h2>
                    <div className="space-y-3">
                      {workspace.servingTokens.map((tok) => (
                        <div
                          key={tok.id}
                          className="rounded-xl border border-cyan-400/35 bg-gradient-to-r from-[#246BFD]/15 via-[#0B1225]/90 to-[#00D9FF]/10 p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-lg font-mono font-bold text-cyan-300">{tok.tokenNumber}</p>
                            <p className="text-xs text-slate-100 font-semibold">
                              {tok.beneficiaryName} · {tok.serviceName} · {tok.counterName}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleTokenStatus(tok.id, { status: 'completed' })}
                              className="ql-btn-success inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Complete
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setNoShowCandidate(tok)}
                              className="ql-btn-danger inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              No-Show
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ordered Waiting Queue */}
                <div className="ql-glass rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="text-sm font-display font-bold text-white">
                        Unified Fair Queue — Online &amp; Walk-in ({workspace.waitingQueue.length})
                      </h2>
                      <p className="text-[11px] text-cyan-300/90 mt-0.5">
                        Fair senior priority &amp; online/walk-in interleaving active · Override counter inline anytime
                      </p>
                    </div>
                    {workspace.heatmap && (
                      <button
                        type="button"
                        onClick={() => setShowHeatmap((v) => !v)}
                        className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                      >
                        <Flame className="w-3.5 h-3.5 text-amber-300" />
                        {showHeatmap ? 'Hide Heatmap' : 'Live Heatmap'}
                      </button>
                    )}
                  </div>

                  {workspace.waitingQueue.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No visitors currently waiting in queue.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {workspace.waitingQueue.map((tok, idx) => (
                        <div
                          key={tok.id}
                          className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono text-slate-400 tabular-nums">#{idx + 1}</span>
                              <span className="text-sm font-mono font-bold text-white">{tok.tokenNumber}</span>
                              <span className="text-xs text-slate-300">· {tok.status.replace('_', ' ')}</span>
                              <span className="text-xs font-mono text-cyan-300 tabular-nums">
                                · ~{tok.estimatedWaitMinutes}m
                              </span>
                              {tok.isSeniorPriority && (
                                <span className="text-xs font-semibold text-amber-300">
                                  · Senior {tok.seniorVerifiedByStaff ? '(Verified)' : '(Unverified)'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 mt-0.5">
                              {tok.beneficiaryName} · {tok.serviceName} · Source:{' '}
                              <strong className="text-white capitalize">{tok.source.replace('_', ' ')}</strong>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {workspace.counters.length > 0 && (
                              <select
                                aria-label={`Assign counter for ${tok.tokenNumber}`}
                                disabled={busy}
                                value={tok.counterId || ''}
                                onChange={(e) => void handleReassignCounter(tok.id, e.target.value)}
                                className="ql-input px-2.5 py-1.5 rounded-lg text-xs max-w-[175px]"
                              >
                                {workspace.counters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} ({c.status})
                                  </option>
                                ))}
                              </select>
                            )}
                            {tok.isSeniorPriority && !tok.seniorVerifiedByStaff && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleTokenStatus(tok.id, { verifySenior: true })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 active:scale-[0.97] text-xs font-semibold transition-all"
                              >
                                <Accessibility className="w-3.5 h-3.5" />
                                Verify Senior
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleTokenStatus(tok.id, { status: 'serving' })}
                              className="ql-neon-btn px-3 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              Serve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setNoShowCandidate(tok)}
                              className="ql-btn-danger px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              No-Show
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live Branch Heatmap (Toggleable) */}
                {showHeatmap && workspace.heatmap && <LiveHeatmapPanel heatmap={workspace.heatmap} compact />}
              </div>

              {/* Walk-in Issue Panel & Recent History */}
              <div className="space-y-6">
                <form onSubmit={handleWalkIn} className="ql-glass rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-cyan-300" />
                    <h2 className="text-sm font-display font-bold text-white">Issue Walk-in Desk Token</h2>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1">Visitor Name</label>
                    <input
                      type="text"
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      placeholder="Walk-in Visitor"
                      className="ql-input w-full px-3 py-2 text-xs rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1">Service</label>
                    <select
                      value={walkInServiceId}
                      onChange={(e) => setWalkInServiceId(e.target.value)}
                      className="ql-input w-full px-3 py-2 text-xs rounded-lg"
                    >
                      {workspace.services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={walkInSenior}
                      onChange={(e) => setWalkInSenior(e.target.checked)}
                      className="rounded border-sky-400/40 bg-[#070B18] accent-cyan-400"
                    />
                    Senior Citizen Priority
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="ql-neon-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold"
                  >
                    {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Generate Walk-in Token
                  </button>
                </form>

                {/* Smart Counter Allocation Advisor */}
                {workspace.counterSuggestions && workspace.counterSuggestions.length > 0 && (
                  <div className="ql-glass rounded-2xl p-5 space-y-3 border border-cyan-400/25">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#00D9FF]" />
                      <h2 className="text-sm font-display font-bold text-white">Smart Counter Allocation Advisor</h2>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Best counter ranked by availability, service capability, live load, and historical speed.
                    </p>
                    <div className="space-y-2.5">
                      {workspace.counterSuggestions.map((sug) => (
                        <div
                          key={sug.serviceId}
                          className="rounded-xl bg-[#070B18]/80 border border-white/10 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{sug.serviceName}</span>
                            <span className="font-mono text-cyan-300 font-semibold">{sug.recommendedCounterName}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">{sug.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Broadcast Queue Delay Advisory */}
                <form onSubmit={handleBroadcastDelay} className="ql-glass rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-amber-300" />
                    <h2 className="text-sm font-display font-bold text-white">Notify Queue Delay</h2>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-1">
                      <label className="block text-[11px] text-slate-300 mb-1">Delay (min)</label>
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={delayMinutes}
                        onChange={(e) => setDelayMinutes(Number(e.target.value) || 15)}
                        className="ql-input w-full px-2.5 py-2 text-xs font-mono rounded-lg"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] text-slate-300 mb-1">Advisory Note (optional)</label>
                      <input
                        type="text"
                        value={delayMessage}
                        onChange={(e) => setDelayMessage(e.target.value)}
                        placeholder="e.g., Counter maintenance in progress"
                        className="ql-input w-full px-2.5 py-2 text-xs rounded-lg"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="ql-btn-secondary w-full py-2 rounded-lg text-xs font-semibold"
                  >
                    Broadcast Delay to Waiting Customers
                  </button>
                </form>

                <div className="ql-pearl-glass rounded-2xl p-5">
                  <h2 className="text-sm font-display font-bold text-[#0B1225] mb-3">
                    Recent Completed / Missed ({workspace.history.length})
                  </h2>
                  {workspace.history.length === 0 ? (
                    <p className="text-xs text-slate-600">No completed or missed tokens recorded yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {workspace.history.slice(0, 10).map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between gap-2 py-2 border-b border-[#0B1225]/10 last:border-0"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-[#1D4ED8]">{h.tokenNumber}</span>
                            <span className="text-slate-700 ml-2 truncate">{h.serviceName}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="capitalize font-semibold text-[#0B1225]">{h.status}</span>
                            {h.status === 'missed' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleRequeueMissed(h.id)}
                                className="ql-btn-secondary-pearl inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold"
                                title="Recall missed visitor back into the active queue"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Recall
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(noShowCandidate)}
        title="Mark Token as No-Show?"
        description={
          noShowCandidate
            ? `Mark token ${noShowCandidate.tokenNumber} (${noShowCandidate.beneficiaryName}) as missed/no-show? This closes the token and advances the queue.`
            : ''
        }
        confirmLabel="Mark No-Show"
        cancelLabel="Cancel"
        variant="danger"
        loading={busy}
        onConfirm={async () => {
          if (!noShowCandidate) return;
          const id = noShowCandidate.id;
          await handleTokenStatus(id, { status: 'missed' });
          setNoShowCandidate(null);
        }}
        onCancel={() => setNoShowCandidate(null)}
      />
    </DashboardShell>
  );
};
