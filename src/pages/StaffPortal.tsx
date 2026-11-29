import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Accessibility,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  Monitor,
  PauseCircle,
  PlayCircle,
  QrCode,
  RefreshCw,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { DashboardShell, type SidebarLink } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch, connectQueueSocket } from '../lib/api.ts';
import type { BranchItem, CounterItem, OrganisationItem, QueueBooking, ServiceItem } from '../shared/types.ts';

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
}

export const StaffPortalPage: React.FC<{ section: 'dashboard' | 'queue' | 'qr' }> = ({ section }) => {
  const { user } = useApp();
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
          <p className="text-sm text-slate-300">Loading branch counters and queue...</p>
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
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-display font-bold text-white">
                      Fair-Interleaved Waiting Queue ({workspace.waitingQueue.length})
                    </h2>
                    <span className="text-xs text-cyan-300/90">Senior priority fairness enabled</span>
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
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-mono text-slate-400 tabular-nums">#{idx + 1}</span>
                              <span className="text-sm font-mono font-bold text-white">{tok.tokenNumber}</span>
                              <span className="text-xs text-slate-300">· {tok.status.replace('_', ' ')}</span>
                              {tok.isSeniorPriority && (
                                <span className="text-xs font-semibold text-amber-300">
                                  · Senior {tok.seniorVerifiedByStaff ? '(Verified)' : '(Unverified)'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 mt-0.5">
                              {tok.beneficiaryName} · {tok.serviceName} · {tok.counterName} · Source: {tok.source}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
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

                <div className="ql-pearl-glass rounded-2xl p-5">
                  <h2 className="text-sm font-display font-bold text-[#0B1225] mb-3">
                    Recent Completed / Closed ({workspace.history.length})
                  </h2>
                  {workspace.history.length === 0 ? (
                    <p className="text-xs text-slate-600">No completed tokens recorded yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {workspace.history.slice(0, 8).map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between py-2 border-b border-[#0B1225]/10 last:border-0"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#1D4ED8]">{h.tokenNumber}</span>
                            <span className="text-slate-700 ml-2">{h.serviceName}</span>
                          </div>
                          <span className="capitalize font-semibold text-[#0B1225]">{h.status}</span>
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
