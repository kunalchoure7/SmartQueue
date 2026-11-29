import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Download,
  Flame,
  Layers,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  Monitor,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Star,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardShell, type SidebarLink } from '../components/DashboardShell.tsx';
import { LiveHeatmapPanel } from '../components/LiveHeatmapPanel.tsx';
import { RegionSelector, type RegionSelection } from '../components/RegionSelector.tsx';
import { EmptyState, OnboardingBanner, SkeletonDashboard } from '../components/UiPolish.tsx';
import { apiFetch, getAuthToken } from '../lib/api.ts';
import type {
  AnonymizedFeedbackRecord,
  BranchHeatmapData,
  BranchItem,
  CounterItem,
  FeedbackAnalyticsSummary,
  OrganisationItem,
  QueueBooking,
  ServiceItem,
  UserAccount,
} from '../shared/types.ts';

const ORG_LINKS: SidebarLink[] = [
  { label: 'Overview', to: '/organisation/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Live Heatmap', to: '/organisation/heatmap', icon: <Flame className="w-4 h-4" /> },
  { label: 'Branches', to: '/organisation/branches', icon: <Building2 className="w-4 h-4" /> },
  { label: 'Services & Docs', to: '/organisation/services', icon: <Wrench className="w-4 h-4" /> },
  { label: 'Counters', to: '/organisation/counters', icon: <Layers className="w-4 h-4" /> },
  { label: 'Staff & Roles', to: '/organisation/staff', icon: <Users className="w-4 h-4" /> },
  { label: 'Live Queue Control', to: '/organisation/queue', icon: <ClipboardList className="w-4 h-4" /> },
  { label: 'Reports & Export', to: '/organisation/reports', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Feedback', to: '/organisation/feedback', icon: <MessageSquare className="w-4 h-4" /> },
  { label: 'Queue Rules', to: '/organisation/settings', icon: <Settings className="w-4 h-4" /> },
];

interface PeriodMetrics {
  totalTokens: number;
  completed: number;
  cancelled: number;
  missed: number;
  onlineCount: number;
  walkInCount: number;
  avgWaitMinutes: number | null;
  avgServiceMinutes: number | null;
}

interface OrgOverviewData {
  organisation: OrganisationItem;
  allOrganisations: OrganisationItem[];
  branches: BranchItem[];
  services: ServiceItem[];
  counters: CounterItem[];
  staff: UserAccount[];
  bookings: QueueBooking[];
  feedback: AnonymizedFeedbackRecord[];
  feedbackSummary?: FeedbackAnalyticsSummary;
  heatmaps?: BranchHeatmapData[];
  analytics: {
    totalTokens: number;
    completedCount: number;
    cancelledCount: number;
    missedCount: number;
    activeCount: number;
    avgWaitMinutes: number | null;
    avgServiceMinutes: number | null;
    periodStats?: {
      daily: PeriodMetrics;
      weekly: PeriodMetrics;
      monthly: PeriodMetrics;
    };
    dailyTrend?: { date: string; label: string; tokens: number; completed: number; avgWaitMinutes: number }[];
    serviceDemand?: {
      serviceId: string;
      serviceName: string;
      prefix: string;
      totalTokens: number;
      completed: number;
      avgWaitMinutes: number;
      avgServiceMinutes: number;
    }[];
    peakHours: { hour: string; count: number }[];
    branchPerformance: { branchId: string; branchName: string; city: string; totalTokens: number; completed: number; waiting: number }[];
    counterPerformance: {
      counterId: string;
      counterName: string;
      status: string;
      served: number;
      waitingAssigned?: number;
      avgServiceMinutes?: number | null;
    }[];
  };
}

export type OrgSection =
  | 'dashboard'
  | 'heatmap'
  | 'branches'
  | 'services'
  | 'counters'
  | 'staff'
  | 'queue'
  | 'reports'
  | 'feedback'
  | 'settings';

const DARK_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0B1225',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  borderRadius: '10px',
  color: '#F1F5F9',
  fontSize: '12px',
};

export const OrganisationPortalPage: React.FC<{ section: OrgSection }> = ({ section }) => {
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [data, setData] = useState<OrgOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [selectedHeatmapBranchId, setSelectedHeatmapBranchId] = useState('all');

  // Branch form
  const [branchName, setBranchName] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchRegion, setBranchRegion] = useState<RegionSelection>({
    country: 'India',
    state: 'Madhya Pradesh',
    district: 'Bhopal',
    city: 'Bhopal',
    locality: 'MP Nagar',
  });

  // Service form
  const [srvBranchId, setSrvBranchId] = useState('');
  const [srvName, setSrvName] = useState('');
  const [srvPrefix, setSrvPrefix] = useState('SRV');
  const [srvDuration, setSrvDuration] = useState(10);
  const [srvLimit, setSrvLimit] = useState(120);
  const [srvDocName, setSrvDocName] = useState('Government Photo ID');

  // Counter form
  const [ctrBranchId, setCtrBranchId] = useState('');
  const [ctrName, setCtrName] = useState('');
  const [ctrServiceIds, setCtrServiceIds] = useState<string[]>([]);

  // Staff form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffBranchId, setStaffBranchId] = useState('');
  const [staffRole, setStaffRole] = useState<'staff_operator' | 'organisation_admin'>('staff_operator');

  // Queue rules form
  const [rules, setRules] = useState({
    seniorPriorityEnabled: true,
    seniorRatioPerNormal: 2,
    noShowGraceMinutes: 10,
    maxRecallAttempts: 2,
    tokenExpiryMinutes: 120,
    allowWalkIns: true,
    walkInInterleaveRatio: 2,
  });

  const load = useCallback(async (orgId?: string) => {
    try {
      const qs = orgId ? `?organisationId=${encodeURIComponent(orgId)}` : '';
      const res = await apiFetch<OrgOverviewData>(`/api/org/overview${qs}`);
      setData(res);
      setRules({
        ...res.organisation.queueRules,
        walkInInterleaveRatio: res.organisation.queueRules.walkInInterleaveRatio ?? 2,
      });
      if (res.branches[0]) {
        setSrvBranchId((p) => p || res.branches[0].id);
        setCtrBranchId((p) => p || res.branches[0].id);
        setStaffBranchId((p) => p || res.branches[0].id);
      }
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load organisation dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(selectedOrgId || undefined);
  }, [selectedOrgId, load]);

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await apiFetch('/api/org/branches', {
        method: 'POST',
        body: {
          organisationId: data.organisation.id,
          name: branchName,
          address: branchAddress,
          ...branchRegion,
        },
      });
      setBranchName('');
      setBranchAddress('');
      setNotice('New branch added successfully.');
      await load(data.organisation.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add branch.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBranchPause = async (branch: BranchItem) => {
    setSubmitting(true);
    try {
      await apiFetch(`/api/org/branches/${encodeURIComponent(branch.id)}`, {
        method: 'PATCH',
        body: { queuePaused: !branch.queuePaused },
      });
      await load(data?.organisation.id);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await apiFetch('/api/org/services', {
        method: 'POST',
        body: {
          organisationId: data.organisation.id,
          branchId: srvBranchId,
          name: srvName,
          prefix: srvPrefix,
          avgDurationMinutes: Number(srvDuration),
          dailyLimit: Number(srvLimit),
          documents: srvDocName.trim()
            ? [{ id: `doc-${Date.now()}`, name: srvDocName.trim(), required: true, instructions: 'Bring original document.' }]
            : [],
        },
      });
      setSrvName('');
      setNotice('Service and document checklist added.');
      await load(data.organisation.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create service.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await apiFetch('/api/org/counters', {
        method: 'POST',
        body: {
          organisationId: data.organisation.id,
          branchId: ctrBranchId,
          name: ctrName,
          serviceIds: ctrServiceIds,
        },
      });
      setCtrName('');
      setCtrServiceIds([]);
      setNotice('Counter created and activated.');
      await load(data.organisation.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create counter.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await apiFetch('/api/org/staff', {
        method: 'POST',
        body: {
          organisationId: data.organisation.id,
          fullName: staffName,
          email: staffEmail,
          password: staffPassword,
          branchId: staffBranchId,
          role: staffRole,
        },
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setNotice('Staff member created and assigned.');
      await load(data.organisation.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create staff account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await apiFetch('/api/org/settings', {
        method: 'PATCH',
        body: { organisationId: data.organisation.id, queueRules: rules },
      });
      setNotice('Queue fairness and no-show policies saved.');
      await load(data.organisation.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadExport = async (format: 'csv' | 'json') => {
    if (!data) return;
    setSubmitting(true);
    try {
      const token = getAuthToken();
      const res = await fetch(
        `/api/org/reports/export?format=${format}&organisationId=${encodeURIComponent(data.organisation.id)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartqueue-${data.organisation.id}-report.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Organisation Portal"
      portalSubtitle={data?.organisation.name || 'Operations & Branches'}
      links={ORG_LINKS}
    >
      <div className="space-y-6 pb-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
              {data?.organisation.category || 'Organisation Management'}
            </p>
            <h1 className="text-2xl font-display font-bold text-white">
              {data?.organisation.name || 'Organisation Dashboard'}
            </h1>
          </div>
          {data && data.allOrganisations.length > 1 && (
            <select
              aria-label="Switch organisation"
              value={data.organisation.id}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="ql-input px-3 py-2 text-xs font-semibold rounded-lg"
            >
              {data.allOrganisations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          )}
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

        {loading || !data ? (
          <SkeletonDashboard cards={4} />
        ) : section === 'dashboard' ? (
          (() => {
            const activePeriod = data.analytics.periodStats?.[period] ?? {
              totalTokens: data.analytics.totalTokens,
              completed: data.analytics.completedCount,
              cancelled: data.analytics.cancelledCount,
              missed: data.analytics.missedCount,
              onlineCount: data.analytics.totalTokens,
              walkInCount: 0,
              avgWaitMinutes: data.analytics.avgWaitMinutes,
              avgServiceMinutes: data.analytics.avgServiceMinutes,
            };
            const summary = data.feedbackSummary;
            const firstHeatmap = data.heatmaps?.[0];

            return (
              <div className="space-y-6">
                <OnboardingBanner
                  storageKey="smartqueue_onboard_org_v1"
                  title="Organisation Command Centre"
                  subtitle="Monitor live branch traffic, counter throughput, wait-time predictions, and anonymized citizen satisfaction in one view."
                  steps={[
                    {
                      label: 'Branches & Services',
                      detail: 'Add branches, services, daily limits, and required citizen documents.',
                      to: '/organisation/services',
                    },
                    {
                      label: 'Counters & Staff',
                      detail: 'Assign counters and staff operators for smart auto-allocation.',
                      to: '/organisation/counters',
                    },
                    {
                      label: 'Live Heatmap & Reports',
                      detail: 'Inspect peak hours, counter efficiency, and export verified CSV/JSON reports.',
                      to: '/organisation/heatmap',
                    },
                  ]}
                />

                {/* Period Selector Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 ql-glass rounded-2xl px-5 py-3.5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Performance Window
                    </p>
                    <p className="text-xs text-slate-400">
                      Live operational statistics computed strictly from recorded queue events
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-xl bg-[#070B18]/80 border border-sky-400/20 p-1">
                      {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPeriod(p)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                            period === p
                              ? 'bg-[#246BFD] text-white shadow-[0_0_16px_rgba(36,107,253,0.45)]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {p === 'daily' ? 'Today' : p === 'weekly' ? '7 Days' : '30 Days'}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => {
                        setRefreshing(true);
                        void load(data.organisation.id);
                      }}
                      className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="ql-glass rounded-2xl p-5">
                    <p className="text-xs text-slate-400">
                      Tokens ({period === 'daily' ? 'Today' : period === 'weekly' ? '7d' : '30d'})
                    </p>
                    <p className="mt-1.5 text-2xl font-display font-bold font-mono tabular-nums text-white">
                      {activePeriod.totalTokens}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 font-mono">
                      Online: {activePeriod.onlineCount} · Walk-in: {activePeriod.walkInCount}
                    </p>
                  </div>
                  <div className="ql-pearl-glass rounded-2xl p-5">
                    <p className="text-xs font-semibold text-slate-600">Active Waiting / Serving</p>
                    <p className="mt-1.5 text-2xl font-display font-bold font-mono tabular-nums text-[#246BFD]">
                      {data.analytics.activeCount}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 font-medium">
                      Completed ({period}): {activePeriod.completed}
                    </p>
                  </div>
                  <div className="ql-glass rounded-2xl p-5">
                    <p className="text-xs text-slate-400">Avg Wait / Service</p>
                    <p className="mt-1.5 text-xl font-display font-bold font-mono tabular-nums text-cyan-300">
                      {activePeriod.avgWaitMinutes !== null
                        ? `${activePeriod.avgWaitMinutes}m / ${activePeriod.avgServiceMinutes ?? '—'}m`
                        : 'Awaiting data'}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 font-mono">
                      Cancelled: {activePeriod.cancelled} · Missed: {activePeriod.missed}
                    </p>
                  </div>
                  <div className="ql-glass rounded-2xl p-5">
                    <p className="text-xs text-slate-400">Citizen Satisfaction</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-2xl font-display font-bold font-mono tabular-nums text-amber-300">
                        {summary?.averageRating !== null && summary?.averageRating !== undefined
                          ? `${summary.averageRating}/5`
                          : '—'}
                      </span>
                      <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {summary?.totalResponses ?? 0} anonymized rating(s)
                    </p>
                  </div>
                </div>

                {/* 14-Day Trend & Peak Hours Charts */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="ql-glass rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm font-display font-bold text-white">14-Day Queue Volume Trend</h2>
                      <Link to="/organisation/reports" className="text-xs font-semibold text-cyan-300 hover:underline">
                        Full Reports →
                      </Link>
                    </div>
                    {!data.analytics.dailyTrend || data.analytics.dailyTrend.every((d) => d.tokens === 0) ? (
                      <p className="text-xs text-slate-400 py-12 text-center">
                        Token trends appear automatically as bookings are created.
                      </p>
                    ) : (
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={data.analytics.dailyTrend}>
                            <defs>
                              <linearGradient id="sqTokensGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#00D9FF" stopOpacity={0.45} />
                                <stop offset="95%" stopColor="#00D9FF" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.22)" />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.22)" />
                            <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                            <Area
                              type="monotone"
                              dataKey="tokens"
                              name="Total Tokens"
                              stroke="#00D9FF"
                              strokeWidth={2}
                              fill="url(#sqTokensGrad)"
                            />
                            <Area
                              type="monotone"
                              dataKey="completed"
                              name="Completed"
                              stroke="#246BFD"
                              strokeWidth={2}
                              fillOpacity={0}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  <div className="ql-glass rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm font-display font-bold text-white">Service Demand Breakdown</h2>
                      <Link to="/organisation/services" className="text-xs font-semibold text-cyan-300 hover:underline">
                        Manage Services →
                      </Link>
                    </div>
                    {!data.analytics.serviceDemand || data.analytics.serviceDemand.length === 0 ? (
                      <p className="text-xs text-slate-400 py-12 text-center">No services configured yet.</p>
                    ) : (
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.analytics.serviceDemand}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                            <XAxis dataKey="prefix" tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.22)" />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.22)" />
                            <Tooltip contentStyle={DARK_TOOLTIP_STYLE} cursor={{ fill: 'rgba(36, 107, 253, 0.12)' }} />
                            <Bar dataKey="totalTokens" name="Total Requests" fill="#246BFD" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="completed" name="Completed" fill="#00D9FF" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Heatmap Compact Snapshot */}
                {firstHeatmap && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-display font-bold text-white">Live Branch Traffic Snapshot</h2>
                      <Link to="/organisation/heatmap" className="text-xs font-semibold text-cyan-300 hover:underline">
                        View All Branch Heatmaps →
                      </Link>
                    </div>
                    <LiveHeatmapPanel heatmap={firstHeatmap} compact />
                  </div>
                )}

                {/* Branch Performance & Quick Launch Displays */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="ql-glass rounded-2xl p-5">
                    <h2 className="text-sm font-display font-bold text-white mb-3">
                      Branch Performance ({data.branches.length})
                    </h2>
                    <div className="space-y-2 text-xs">
                      {data.analytics.branchPerformance.map((bp) => (
                        <div
                          key={bp.branchId}
                          className="flex items-center justify-between py-2.5 border-b border-sky-400/12 last:border-0"
                        >
                          <div>
                            <p className="font-semibold text-white">{bp.branchName}</p>
                            <p className="text-slate-400">{bp.city}</p>
                          </div>
                          <div className="font-mono tabular-nums text-right text-slate-200">
                            <span className="text-cyan-300 font-bold">{bp.waiting} active</span> ·{' '}
                            <span className="text-emerald-300">{bp.completed} done</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="ql-pearl-glass rounded-2xl p-5">
                    <h2 className="text-sm font-display font-bold text-[#0B1225] mb-3">Quick Launch Displays</h2>
                    <div className="space-y-2.5">
                      {data.branches.map((br) => (
                        <div
                          key={br.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0B1225]/12 bg-white/60 p-3 text-xs"
                        >
                          <span className="font-semibold text-[#0B1225]">{br.name}</span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link to={`/live-board/${br.id}`} className="ql-btn-secondary-pearl px-2.5 py-1 rounded-md text-xs font-semibold">
                              Live Board
                            </Link>
                            <Link to={`/kiosk/${br.id}`} className="ql-btn-tertiary-pearl px-2 py-1 rounded-md text-xs font-semibold">
                              Walk-in Kiosk
                            </Link>
                            <Link to="/staff/queue" className="ql-btn-tertiary-pearl px-2 py-1 rounded-md text-xs font-semibold">
                              Staff Desk
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        ) : section === 'heatmap' ? (
          <div className="space-y-6">
            <div className="ql-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-bold text-white">Live Queue Activity Heatmaps</h2>
                <p className="text-xs text-slate-300">
                  Real-time traffic intensity, peak hours, quieter booking windows, and counter workload per branch.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {data.branches.length > 1 && (
                  <select
                    aria-label="Filter branch heatmap"
                    value={selectedHeatmapBranchId}
                    onChange={(e) => setSelectedHeatmapBranchId(e.target.value)}
                    className="ql-input px-3 py-2 text-xs rounded-xl"
                  >
                    <option value="all">All Branches ({data.branches.length})</option>
                    {data.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={refreshing}
                  onClick={() => {
                    setRefreshing(true);
                    void load(data.organisation.id);
                  }}
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-300 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh Heatmap
                </button>
              </div>
            </div>

            {!data.heatmaps || data.heatmaps.length === 0 ? (
              <EmptyState
                icon={<Flame className="w-6 h-6" />}
                title="No active branch heatmaps yet"
                description="Add a branch and counters to automatically track hourly queue intensity and peak hours."
                actionLabel="Add Branch"
                actionTo="/organisation/branches"
              />
            ) : (
              <div className="space-y-6">
                {data.heatmaps
                  .filter((hm) => selectedHeatmapBranchId === 'all' || hm.branchId === selectedHeatmapBranchId)
                  .map((hm) => (
                    <LiveHeatmapPanel key={hm.branchId} heatmap={hm} />
                  ))}
              </div>
            )}
          </div>
        ) : section === 'branches' ? (
          <div className="space-y-6">
            <form onSubmit={handleAddBranch} className="ql-glass rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-white">Add New Branch</h2>
              <RegionSelector value={branchRegion} onChange={setBranchRegion} requiredFields />
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="Branch Name (e.g., Arera Colony Wing)"
                  className="ql-input px-3.5 py-2.5 text-sm rounded-xl"
                />
                <input
                  type="text"
                  required
                  value={branchAddress}
                  onChange={(e) => setBranchAddress(e.target.value)}
                  placeholder="Full Street Address"
                  className="ql-input px-3.5 py-2.5 text-sm rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="ql-neon-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Branch
              </button>
            </form>

            <div className="grid md:grid-cols-2 gap-4">
              {data.branches.map((br) => (
                <div key={br.id} className="ql-glass rounded-2xl p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{br.name}</h3>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleToggleBranchPause(br)}
                      className={`px-3 py-1.5 rounded-lg font-semibold ${
                        br.queuePaused
                          ? 'border border-amber-400/45 bg-amber-500/18 text-amber-200 hover:bg-amber-500/28 active:scale-[0.98] transition-all'
                          : 'ql-btn-secondary'
                      }`}
                    >
                      {br.queuePaused ? 'Resume Queue' : 'Pause Queue'}
                    </button>
                  </div>
                  <p className="text-slate-300">{br.address}</p>
                  <p className="text-slate-400">
                    {br.locality}, {br.city}, {br.district}, {br.state}
                  </p>
                  <div className="pt-2 flex items-center gap-2">
                    <Link
                      to={`/live-board/${br.id}`}
                      className="ql-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold"
                    >
                      <Monitor className="w-3.5 h-3.5 text-cyan-300" />
                      Live Board
                    </Link>
                    <Link to={`/kiosk/${br.id}`} className="ql-btn-tertiary px-2.5 py-1.5 rounded-lg font-semibold">
                      Kiosk Mode
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : section === 'services' ? (
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddService} className="ql-glass rounded-2xl p-5 space-y-3.5">
              <h2 className="text-sm font-display font-bold text-white">Create Service & Checklist</h2>
              <select
                value={srvBranchId}
                onChange={(e) => setSrvBranchId(e.target.value)}
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                placeholder="Service Name (e.g., Cardiology OPD)"
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={srvPrefix}
                  onChange={(e) => setSrvPrefix(e.target.value.toUpperCase())}
                  placeholder="Prefix"
                  className="ql-input px-2.5 py-2 text-xs font-mono rounded-lg"
                />
                <input
                  type="number"
                  min={2}
                  value={srvDuration}
                  onChange={(e) => setSrvDuration(Number(e.target.value))}
                  placeholder="Min"
                  className="ql-input px-2.5 py-2 text-xs font-mono rounded-lg"
                />
                <input
                  type="number"
                  min={1}
                  value={srvLimit}
                  onChange={(e) => setSrvLimit(Number(e.target.value))}
                  placeholder="Daily cap"
                  className="ql-input px-2.5 py-2 text-xs font-mono rounded-lg"
                />
              </div>
              <input
                type="text"
                value={srvDocName}
                onChange={(e) => setSrvDocName(e.target.value)}
                placeholder="Required Document Checklist Item"
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              />
              <button
                type="submit"
                disabled={submitting}
                className="ql-neon-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Add Service
              </button>
            </form>

            <div className="lg:col-span-2 ql-glass rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-display font-bold text-white">Active Services ({data.services.length})</h2>
              {data.services.map((s) => (
                <div key={s.id} className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      <span className="text-cyan-300 font-mono">[{s.prefix}]</span> {s.name}
                    </span>
                    <span className="font-mono text-slate-300">
                      ~{s.avgDurationMinutes}m · Cap {s.dailyLimit}/day
                    </span>
                  </div>
                  <p className="text-slate-400 mt-1">
                    Documents: {s.documents.map((d) => d.name).join(', ') || 'None specified'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : section === 'counters' ? (
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddCounter} className="ql-glass rounded-2xl p-5 space-y-3.5">
              <h2 className="text-sm font-display font-bold text-white">Add Counter / Desk</h2>
              <select
                value={ctrBranchId}
                onChange={(e) => setCtrBranchId(e.target.value)}
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={ctrName}
                onChange={(e) => setCtrName(e.target.value)}
                placeholder="Counter Name (e.g., Counter 3 — Priority)"
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              />
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-300">Services handled:</p>
                {data.services
                  .filter((s) => s.branchId === ctrBranchId)
                  .map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ctrServiceIds.includes(s.id)}
                        onChange={(e) =>
                          setCtrServiceIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                          )
                        }
                        className="accent-cyan-400"
                      />
                      {s.name}
                    </label>
                  ))}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="ql-neon-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Create Counter
              </button>
            </form>

            <div className="lg:col-span-2 ql-glass rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-display font-bold text-white">Branch Counters ({data.counters.length})</h2>
              {data.counters.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-white">{c.name}</p>
                    <p className="text-slate-400">
                      Status: <strong className="capitalize text-slate-200">{c.status}</strong> · Serving:{' '}
                      <span className="font-mono text-cyan-300">{c.currentTokenNumber || 'Idle'}</span>
                    </p>
                  </div>
                  <span className="text-slate-300">{c.assignedStaffName || 'Unassigned'}</span>
                </div>
              ))}
            </div>
          </div>
        ) : section === 'staff' ? (
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={handleAddStaff} className="ql-glass rounded-2xl p-5 space-y-3.5">
              <h2 className="text-sm font-display font-bold text-white">Create Staff Operator</h2>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Full Name"
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              />
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="staff@organisation.org"
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              />
              <input
                type="password"
                required
                minLength={8}
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                placeholder="Initial Password (min 8 chars)"
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              />
              <select
                value={staffBranchId}
                onChange={(e) => setStaffBranchId(e.target.value)}
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              >
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as 'staff_operator' | 'organisation_admin')}
                className="ql-input w-full px-3 py-2 text-xs rounded-lg"
              >
                <option value="staff_operator">Staff Operator</option>
                <option value="organisation_admin">Organisation Admin</option>
              </select>
              <button
                type="submit"
                disabled={submitting}
                className="ql-neon-btn w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Create &amp; Assign Staff
              </button>
            </form>

            <div className="lg:col-span-2 ql-glass rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-display font-bold text-white">Assigned Team ({data.staff.length})</h2>
              {data.staff.length === 0 ? (
                <p className="text-xs text-slate-400">No staff accounts created yet.</p>
              ) : (
                data.staff.map((st) => (
                  <div
                    key={st.id}
                    className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-3.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{st.fullName}</p>
                      <p className="text-slate-400">{st.email}</p>
                    </div>
                    <span className="font-semibold capitalize text-cyan-300">{st.role.replace('_', ' ')}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : section === 'queue' ? (
          <div className="ql-glass rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-bold text-white">Organisation Queue Monitor</h2>
                <p className="text-xs text-slate-300">
                  To call next tokens, verify QR codes, or issue walk-in tokens, open the live Staff Counter Desk.
                </p>
              </div>
              <Link to="/staff/queue" className="ql-neon-btn px-4 py-2 rounded-lg text-xs font-semibold">
                Open Live Counter Control →
              </Link>
            </div>
            <div className="overflow-x-auto rounded-xl border border-sky-400/15">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1225] border-b border-sky-400/18 text-slate-400 uppercase">
                  <tr>
                    <th className="px-3.5 py-2.5">Token</th>
                    <th className="px-3.5 py-2.5">Branch</th>
                    <th className="px-3.5 py-2.5">Service</th>
                    <th className="px-3.5 py-2.5">Source</th>
                    <th className="px-3.5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-400/10 text-slate-200">
                  {data.bookings.slice(0, 25).map((b) => (
                    <tr key={b.id} className="hover:bg-[#0B1225]/60 transition-colors">
                      <td className="px-3.5 py-2.5 font-mono font-bold text-cyan-300">{b.tokenNumber}</td>
                      <td className="px-3.5 py-2.5">{b.branchName}</td>
                      <td className="px-3.5 py-2.5">{b.serviceName}</td>
                      <td className="px-3.5 py-2.5 capitalize text-slate-300">{b.source}</td>
                      <td className="px-3.5 py-2.5 capitalize font-semibold text-white">
                        {b.status.replace('_', ' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : section === 'reports' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 ql-glass rounded-2xl p-5">
              <div>
                <h2 className="text-base font-display font-bold text-white">Performance Analytics &amp; Report Exports</h2>
                <p className="text-xs text-slate-300">
                  Daily, weekly, and monthly operational metrics computed strictly from real recorded token events.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-[#070B18]/80 border border-sky-400/20 p-1">
                  {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                        period === p ? 'bg-[#246BFD] text-white' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {p === 'daily' ? 'Daily' : p === 'weekly' ? 'Weekly' : 'Monthly'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDownloadExport('csv')}
                  className="ql-neon-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  Export CSV
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDownloadExport('json')}
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5 text-cyan-300" />}
                  Export JSON
                </button>
              </div>
            </div>

            {data.analytics.periodStats && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {(() => {
                  const ps = data.analytics.periodStats[period];
                  return (
                    <>
                      <div className="ql-glass rounded-xl p-4">
                        <p className="text-[11px] text-slate-400 uppercase">Issued ({period})</p>
                        <p className="mt-1 text-xl font-mono font-bold text-white">{ps.totalTokens}</p>
                      </div>
                      <div className="ql-glass rounded-xl p-4">
                        <p className="text-[11px] text-slate-400 uppercase">Completed</p>
                        <p className="mt-1 text-xl font-mono font-bold text-emerald-300">{ps.completed}</p>
                      </div>
                      <div className="ql-glass rounded-xl p-4">
                        <p className="text-[11px] text-slate-400 uppercase">Online / Walk-in</p>
                        <p className="mt-1 text-lg font-mono font-bold text-cyan-300">
                          {ps.onlineCount} / {ps.walkInCount}
                        </p>
                      </div>
                      <div className="ql-glass rounded-xl p-4">
                        <p className="text-[11px] text-slate-400 uppercase">Avg Wait</p>
                        <p className="mt-1 text-xl font-mono font-bold text-amber-300">
                          {ps.avgWaitMinutes !== null ? `${ps.avgWaitMinutes}m` : '—'}
                        </p>
                      </div>
                      <div className="ql-glass rounded-xl p-4">
                        <p className="text-[11px] text-slate-400 uppercase">Avg Service</p>
                        <p className="mt-1 text-xl font-mono font-bold text-violet-300">
                          {ps.avgServiceMinutes !== null ? `${ps.avgServiceMinutes}m` : '—'}
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="ql-glass rounded-2xl p-5">
                <h3 className="text-sm font-display font-bold text-white mb-4">Peak Booking Hours (08:00 – 19:00)</h3>
                {data.analytics.peakHours.every((h) => h.count === 0) ? (
                  <p className="text-xs text-slate-400 py-12 text-center">
                    Insufficient booking history to chart peak hours yet.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.analytics.peakHours}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                        <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.25)" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.25)" />
                        <Tooltip contentStyle={DARK_TOOLTIP_STYLE} cursor={{ fill: 'rgba(36, 107, 253, 0.12)' }} />
                        <Bar dataKey="count" name="Bookings" fill="#246BFD" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="ql-glass rounded-2xl p-5">
                <h3 className="text-sm font-display font-bold text-white mb-4">Counter Throughput &amp; Backlog</h3>
                {data.analytics.counterPerformance.length === 0 ? (
                  <p className="text-xs text-slate-400 py-12 text-center">No counters configured.</p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.analytics.counterPerformance}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                        <XAxis
                          dataKey="counterName"
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          stroke="rgba(148,163,184,0.25)"
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} stroke="rgba(148,163,184,0.25)" />
                        <Tooltip contentStyle={DARK_TOOLTIP_STYLE} cursor={{ fill: 'rgba(0, 217, 255, 0.12)' }} />
                        <Bar dataKey="served" name="Served" fill="#00D9FF" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="waitingAssigned" name="Waiting" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Service Demand & Counter Efficiency Table */}
            {data.analytics.serviceDemand && data.analytics.serviceDemand.length > 0 && (
              <div className="ql-glass rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-display font-bold text-white">Service Demand Trends</h3>
                <div className="overflow-x-auto rounded-xl border border-sky-400/15">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0B1225] border-b border-sky-400/18 text-slate-400 uppercase">
                      <tr>
                        <th className="px-3.5 py-2.5">Service</th>
                        <th className="px-3.5 py-2.5">Total Tokens</th>
                        <th className="px-3.5 py-2.5">Completed</th>
                        <th className="px-3.5 py-2.5">Avg Wait</th>
                        <th className="px-3.5 py-2.5">Avg Service</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-400/10 text-slate-200 font-mono">
                      {data.analytics.serviceDemand.map((s) => (
                        <tr key={s.serviceId} className="hover:bg-[#0B1225]/60">
                          <td className="px-3.5 py-2.5 font-sans font-semibold text-white">
                            <span className="font-mono text-cyan-300 mr-1.5">[{s.prefix}]</span>
                            {s.serviceName}
                          </td>
                          <td className="px-3.5 py-2.5">{s.totalTokens}</td>
                          <td className="px-3.5 py-2.5 text-emerald-300">{s.completed}</td>
                          <td className="px-3.5 py-2.5 text-amber-300">{s.avgWaitMinutes}m</td>
                          <td className="px-3.5 py-2.5 text-cyan-300">{s.avgServiceMinutes}m</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : section === 'feedback' ? (
          <div className="space-y-6">
            <div className="ql-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-bold text-white">
                  Anonymized Citizen Satisfaction Analytics
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Aggregated post-service ratings to improve wait times and service quality.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/12 border border-emerald-400/30 px-3 py-1.5 text-xs text-emerald-200 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                Customer identities strictly anonymized
              </div>
            </div>

            {data.feedbackSummary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="ql-glass rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Overall Satisfaction</p>
                  <p className="mt-1.5 text-2xl font-mono font-bold text-amber-300">
                    {data.feedbackSummary.averageRating !== null ? `${data.feedbackSummary.averageRating} / 5` : '—'}
                  </p>
                </div>
                <div className="ql-glass rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Wait-Time Satisfaction</p>
                  <p className="mt-1.5 text-2xl font-mono font-bold text-cyan-300">
                    {data.feedbackSummary.averageWaitTimeExperience !== null
                      ? `${data.feedbackSummary.averageWaitTimeExperience} / 5`
                      : '—'}
                  </p>
                </div>
                <div className="ql-glass rounded-2xl p-5">
                  <p className="text-xs text-slate-400">Service Quality Rating</p>
                  <p className="mt-1.5 text-2xl font-mono font-bold text-emerald-300">
                    {data.feedbackSummary.averageServiceExperience !== null
                      ? `${data.feedbackSummary.averageServiceExperience} / 5`
                      : '—'}
                  </p>
                </div>
                <div className="ql-pearl-glass rounded-2xl p-5">
                  <p className="text-xs font-semibold text-slate-600">Verified Responses</p>
                  <p className="mt-1.5 text-2xl font-mono font-bold text-[#246BFD]">
                    {data.feedbackSummary.totalResponses}
                  </p>
                </div>
              </div>
            )}

            {data.feedbackSummary && data.feedbackSummary.totalResponses > 0 && (
              <div className="ql-glass rounded-2xl p-5 space-y-2.5">
                <h3 className="text-sm font-display font-bold text-white">Rating Distribution</h3>
                {data.feedbackSummary.ratingDistribution.map((row) => {
                  const pct = Math.round((row.count / Math.max(1, data.feedbackSummary!.totalResponses)) * 100);
                  return (
                    <div key={row.stars} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-mono font-semibold text-amber-300">{row.stars} ★</span>
                      <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#246BFD] to-[#00D9FF]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-16 text-right font-mono text-slate-300">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="ql-glass rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-display font-bold text-white">
                Recent Anonymized Visit Feedback ({data.feedback.length})
              </h3>
              {data.feedback.length === 0 ? (
                <EmptyState
                  icon={<MessageSquare className="w-6 h-6" />}
                  title="No verified visit ratings yet"
                  description="Once citizens complete their tokens and submit ratings, anonymized insights will appear here."
                />
              ) : (
                data.feedback.map((f) => (
                  <div key={f.id} className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-4 text-xs space-y-1.5">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-bold text-white">
                        Verified Citizen · {f.branchName} ({f.serviceName})
                      </span>
                      <span className="font-mono font-bold text-amber-300">Overall {f.rating}/5 ★</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>Service Quality: {f.serviceExperience}/5</span>
                      <span>Wait Experience: {f.waitTimeExperience}/5</span>
                      <span>{new Date(f.createdAt).toLocaleDateString()}</span>
                    </div>
                    {f.comment && <p className="pt-1 text-slate-200 leading-relaxed">{f.comment}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveRules} className="max-w-2xl ql-glass rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-white">
              Queue Fairness, Walk-in Interleaving &amp; No-Show Policies
            </h2>
            <p className="text-xs text-slate-300">
              Configure how online appointments, walk-in tokens, senior priority citizens, and missed appointments are ordered fairly in one unified queue.
            </p>
            <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={rules.seniorPriorityEnabled}
                onChange={(e) => setRules({ ...rules, seniorPriorityEnabled: e.target.checked })}
                className="accent-cyan-400"
              />
              Enable Senior Citizen Priority Interleaving
            </label>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-200 mb-1">
                  Normal Tokens per 1 Senior Priority Token
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={rules.seniorRatioPerNormal}
                  onChange={(e) => setRules({ ...rules, seniorRatioPerNormal: Number(e.target.value) })}
                  className="ql-input w-full px-3 py-2 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">
                  Online Appointments per 1 Walk-in Token
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={rules.walkInInterleaveRatio}
                  onChange={(e) => setRules({ ...rules, walkInInterleaveRatio: Number(e.target.value) })}
                  className="ql-input w-full px-3 py-2 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">No-Show Grace Period (Minutes)</label>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={rules.noShowGraceMinutes}
                  onChange={(e) => setRules({ ...rules, noShowGraceMinutes: Number(e.target.value) })}
                  className="ql-input w-full px-3 py-2 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-200 mb-1">Max Missed-Token Recall Attempts</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={rules.maxRecallAttempts}
                  onChange={(e) => setRules({ ...rules, maxRecallAttempts: Number(e.target.value) })}
                  className="ql-input w-full px-3 py-2 rounded-lg font-mono"
                />
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={rules.allowWalkIns}
                onChange={(e) => setRules({ ...rules, allowWalkIns: e.target.checked })}
                className="accent-cyan-400"
              />
              Allow Self-Service Kiosk &amp; Desk Walk-in Tokens
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="ql-neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Save Queue Rules
            </button>
          </form>
        )}
      </div>
    </DashboardShell>
  );
};
