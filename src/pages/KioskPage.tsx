import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  CheckCircle2,
  Globe,
  Loader2,
  Monitor,
  Printer,
  RotateCcw,
  Ticket,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { SUPPORTED_LANGUAGES } from '../shared/i18n.ts';
import type { BranchItem, CounterItem, OrganisationItem, QueueBooking, ServiceItem } from '../shared/types.ts';

interface KioskBranchResponse {
  organisation: OrganisationItem;
  branch: BranchItem;
  services: ServiceItem[];
  counters: CounterItem[];
}

export const KioskPage: React.FC = () => {
  const { branchId } = useParams<{ branchId: string }>();
  const navigate = useNavigate();
  const { language, setLanguage } = useApp();

  const [data, setData] = useState<KioskBranchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedCounterId, setSelectedCounterId] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [isSeniorPriority, setIsSeniorPriority] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [issued, setIssued] = useState<{ booking: QueueBooking; qrDataUrl: string } | null>(null);

  useEffect(() => {
    if (!branchId) return;
    setLoading(true);
    void apiFetch<KioskBranchResponse>(`/api/kiosk/${encodeURIComponent(branchId)}`)
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Kiosk branch not found.');
      })
      .finally(() => setLoading(false));
  }, [branchId]);

  const handleIssueToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId || !selectedServiceId) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ booking: QueueBooking; qrDataUrl: string }>(
        `/api/kiosk/${encodeURIComponent(branchId)}/token`,
        {
          method: 'POST',
          body: {
            serviceId: selectedServiceId,
            counterId: selectedCounterId || undefined,
            visitorName: visitorName.trim() || 'Walk-in Visitor',
            isSeniorPriority,
          },
        }
      );
      setIssued(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate walk-in token.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setIssued(null);
    setSelectedServiceId('');
    setSelectedCounterId('');
    setVisitorName('');
    setIsSeniorPriority(false);
    setError('');
  };

  const compatibleCounters = data
    ? data.counters.filter((c) => c.serviceIds.length === 0 || c.serviceIds.includes(selectedServiceId))
    : [];

  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100 flex flex-col ql-grid-bg">
      <header className="bg-[#060A17]/90 backdrop-blur-xl border-b border-blue-400/20 text-white px-4 sm:px-8 py-4 print:hidden">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              title="Go back to previous page"
              onClick={() => {
                const idx = (window.history.state as { idx?: number } | null)?.idx;
                if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate('/organisations');
                }
              }}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-300" />
              Back
            </button>
            <div className="h-4 w-px bg-blue-400/20" />
            <div>
              <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider">
                Self-Service Walk-in Kiosk
              </p>
              <h1 className="text-lg font-display font-bold text-white">
                {data ? `${data.organisation.name} — ${data.branch.name}` : 'SmartQueue Kiosk'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {branchId && (
              <Link
                to={`/live-board/${branchId}`}
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <Monitor className="w-4 h-4 text-cyan-300" />
                Live Display
              </Link>
            )}
            <div className="relative flex items-center">
              <Globe className="w-4 h-4 text-cyan-300/80 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Kiosk language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-lg ql-input text-xs font-semibold"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 pb-24">
        {loading ? (
          <div className="py-20 text-center text-slate-400">Loading walk-in kiosk...</div>
        ) : !data ? (
          <div className="ql-glass rounded-2xl p-8 text-center">
            <p className="text-rose-200 font-medium">{error || 'Branch kiosk unavailable.'}</p>
            <Link to="/organisations" className="mt-4 inline-block text-sm font-semibold text-cyan-300 hover:underline">
              Browse Approved Organisations
            </Link>
          </div>
        ) : issued ? (
          <div className="max-w-lg mx-auto ql-glass-strong rounded-3xl border-cyan-400/45 p-8 text-center">
            <CheckCircle2 className="w-10 h-10 text-cyan-300 mx-auto" />
            <p className="mt-2 text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Walk-in Digital Token Issued
            </p>
            <p className="mt-2 text-5xl font-display font-extrabold font-mono tabular-nums text-white">
              {issued.booking.tokenNumber}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-300">
              {issued.booking.serviceName} · {issued.booking.counterName}
            </p>

            {/* White quiet-zone frame around dark-on-white QR code for guaranteed scanner readability */}
            <div className="my-6 flex justify-center">
              <div className="p-2.5 rounded-2xl bg-white shadow-[0_0_28px_rgba(0,217,255,0.28)]">
                <img
                  src={issued.qrDataUrl}
                  alt={`QR verification code for token ${issued.booking.tokenNumber}`}
                  className="w-44 h-44"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left bg-[#0B1225]/90 rounded-xl p-4 border border-blue-400/20 text-xs">
              <div>
                <p className="text-slate-400">Booking Code</p>
                <p className="font-mono font-bold text-white mt-0.5">{issued.booking.bookingCode}</p>
              </div>
              <div>
                <p className="text-slate-400">Queue Position</p>
                <p className="font-mono font-bold text-cyan-300 mt-0.5 tabular-nums">#{issued.booking.queuePosition}</p>
              </div>
              <div>
                <p className="text-slate-400">Est. Wait</p>
                <p className="font-mono font-bold text-white mt-0.5 tabular-nums">
                  {issued.booking.estimatedWaitMinutes} min
                </p>
              </div>
              <div>
                <p className="text-slate-400">Priority</p>
                <p className="font-semibold text-white mt-0.5">
                  {issued.booking.isSeniorPriority ? 'Senior Citizen Priority' : 'Standard Queue'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="ql-btn-secondary inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
              >
                <Printer className="w-4 h-4" />
                Print Slip
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="ql-neon-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Home
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleIssueToken} className="space-y-8">
            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-sm text-rose-200">{error}</div>
            )}

            {/* Step 1: Large Touchscreen Service Picker */}
            <div>
              <h2 className="text-lg font-display font-bold text-white mb-3">
                1. Tap the Service You Need Today
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.services.map((srv) => {
                  const selected = selectedServiceId === srv.id;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setSelectedServiceId(srv.id);
                        setSelectedCounterId('');
                      }}
                      className={`p-5 rounded-2xl border-2 text-left transition-all active:scale-[0.985] ${
                        selected
                          ? 'border-cyan-400 bg-blue-500/20 shadow-[0_0_24px_rgba(0,217,255,0.22)]'
                          : 'ql-card-interactive border-blue-400/20 bg-[#0B1225]/85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-mono font-bold text-cyan-300">{srv.prefix}</p>
                        {selected && <CheckCircle2 className="w-4 h-4 text-cyan-300" />}
                      </div>
                      <p className="mt-1 text-lg font-display font-bold text-white">{srv.name}</p>
                      <p className="mt-1 text-xs text-slate-300 line-clamp-2">{srv.description}</p>
                      <p className="mt-3 text-xs font-mono tabular-nums text-slate-400">
                        ~{srv.avgDurationMinutes} min/visitor · {srv.operatingHoursLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Optional Counter + Visitor Details */}
            {selectedServiceId && (
              <div className="ql-glass rounded-2xl p-6 space-y-5">
                <h2 className="text-lg font-display font-bold text-white">2. Visitor Details</h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-1.5">
                      Visitor Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-4 py-3 text-base rounded-xl ql-input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-1.5">
                      Counter Preference
                    </label>
                    <select
                      value={selectedCounterId}
                      onChange={(e) => setSelectedCounterId(e.target.value)}
                      className="w-full px-4 py-3 text-base rounded-xl ql-input"
                    >
                      <option value="">Auto-assign fastest counter</option>
                      {compatibleCounters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isSeniorPriority}
                  onClick={() => setIsSeniorPriority((v) => !v)}
                  className={`w-full p-4 rounded-xl border-2 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] ${
                    isSeniorPriority
                      ? 'border-cyan-400 bg-blue-500/20 text-white'
                      : 'border-blue-400/25 bg-[#0B1225]/85 text-slate-200 hover:border-cyan-400/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Accessibility className="w-6 h-6 text-cyan-300 shrink-0" />
                    <div>
                      <p className="font-semibold text-sm text-white">Senior Citizen Priority Queue (60+)</p>
                      <p className="text-xs text-slate-300">
                        Verified fairly by reception staff using configured priority interleaving.
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2.5 shrink-0">
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        isSeniorPriority ? 'bg-[#246BFD]' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                          isSeniorPriority ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300 w-8">
                      {isSeniorPriority ? 'On' : 'Off'}
                    </span>
                  </div>
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="ql-btn-secondary px-5 py-3 rounded-xl text-sm font-semibold"
                  >
                    Start Over
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="ql-neon-btn inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-base font-bold"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Ticket className="w-5 h-5" />}
                    {submitting ? 'Issuing Token...' : 'Issue Walk-in Token'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </main>
    </div>
  );
};
