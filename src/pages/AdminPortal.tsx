import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  LayoutDashboard,
  Loader2,
  MapPin,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { DashboardShell, type SidebarLink } from '../components/DashboardShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type {
  AuditLogItem,
  CountryNode,
  IntegrationStatusReport,
  OrganisationApplication,
  OrganisationItem,
  QueueBooking,
  UserAccount,
  UserRole,
} from '../shared/types.ts';

const ADMIN_LINKS: SidebarLink[] = [
  { label: 'Platform Overview', to: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Organisations & Apps', to: '/admin/organisations', icon: <Building2 className="w-4 h-4" /> },
  { label: 'Users & Roles', to: '/admin/users', icon: <Users className="w-4 h-4" /> },
  { label: 'Regions Hierarchy', to: '/admin/regions', icon: <MapPin className="w-4 h-4" /> },
  { label: 'Languages', to: '/admin/languages', icon: <Globe className="w-4 h-4" /> },
  { label: 'Live Analytics', to: '/admin/analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'System Settings', to: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: <FileText className="w-4 h-4" /> },
];

interface AdminOverviewData {
  metrics: {
    totalUsers: number;
    approvedOrganisations: number;
    pendingApplications: number;
    totalBranches: number;
    totalBookings: number;
    activeQueues: number;
    completedBookings: number;
  };
  organisations: OrganisationItem[];
  applications: OrganisationApplication[];
  users: UserAccount[];
  countries: CountryNode[];
  languages: { code: string; name: string; nativeName: string; dir: string }[];
  languageOverrides: Record<string, Record<string, string>>;
  auditLogs: AuditLogItem[];
  systemSettings: {
    defaultNoShowGraceMinutes: number;
    allowPublicRegistration: boolean;
    maintenanceMode: boolean;
  };
  activeBookings: QueueBooking[];
}

export type AdminSection =
  | 'dashboard'
  | 'organisations'
  | 'users'
  | 'regions'
  | 'languages'
  | 'analytics'
  | 'settings'
  | 'audit-logs';

export const AdminPortalPage: React.FC<{ section: AdminSection }> = ({ section }) => {
  const { refreshRegions } = useApp();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatusReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmState, setConfirmState] = useState<
    | { kind: 'reject_app'; id: string; name: string }
    | { kind: 'suspend_org'; id: string; name: string }
    | null
  >(null);

  // Region add form
  const [countryName, setCountryName] = useState('India');
  const [stateName, setStateName] = useState('');
  const [stateType, setStateType] = useState<'state' | 'union_territory'>('state');
  const [districtName, setDistrictName] = useState('');
  const [cityName, setCityName] = useState('');
  const [localityName, setLocalityName] = useState('');

  // Language override form
  const [langCode, setLangCode] = useState('hi');
  const [langKey, setLangKey] = useState('hero.tagline');
  const [langVal, setLangVal] = useState('');

  const load = useCallback(async () => {
    try {
      const [overview, integ] = await Promise.all([
        apiFetch<AdminOverviewData>('/api/admin/overview'),
        apiFetch<IntegrationStatusReport>('/api/integrations/status'),
      ]);
      setData(overview);
      setIntegrations(integ);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load platform administration data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReviewApp = async (id: string, decision: 'approved' | 'rejected' | 'under_review') => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await apiFetch(`/api/admin/applications/${encodeURIComponent(id)}/review`, {
        method: 'POST',
        body: { decision },
      });
      setNotice(`Application marked as ${decision}.`);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to update application.');
    } finally {
      setBusy(false);
    }
  };

  const handleOrgStatus = async (id: string, status: OrganisationItem['status']) => {
    setBusy(true);
    try {
      await apiFetch(`/api/admin/organisations/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setNotice(`Organisation status updated to ${status}.`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleUserRole = async (userId: string, role: UserRole, organisationId?: string) => {
    await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: { role, organisationId },
    });
    setNotice('User role updated.');
    await load();
  };

  const handleAddRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await apiFetch('/api/admin/regions', {
        method: 'POST',
        body: { countryName, stateName, stateType, districtName, cityName, localityName },
      });
      setNotice('Region hierarchy updated successfully.');
      setLocalityName('');
      await refreshRegions();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add region.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveLangOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await apiFetch('/api/admin/languages', {
        method: 'POST',
        body: { langCode, key: langKey, value: langVal },
      });
      setLangVal('');
      setNotice(`Saved translation override for ${langCode}.${langKey}.`);
      await refreshRegions();
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save override.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSetting = async (patch: Partial<AdminOverviewData['systemSettings']>) => {
    setBusy(true);
    try {
      await apiFetch('/api/admin/settings', { method: 'PATCH', body: patch });
      setNotice('System settings saved.');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const india = data?.countries.find((c) => c.name === 'India');
  const indiaStatesCount = india?.states.filter((s) => s.type === 'state').length ?? 0;
  const indiaUtsCount = india?.states.filter((s) => s.type === 'union_territory').length ?? 0;

  return (
    <DashboardShell
      portalTitle="Platform Administrator"
      portalSubtitle="SmartQueue Governance & Approvals"
      links={ADMIN_LINKS}
    >
      <div className="space-y-6 pb-24">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">Platform Governance</p>
          <h1 className="text-2xl font-display font-bold text-white">
            {section === 'dashboard'
              ? 'Platform Overview'
              : section === 'organisations'
                ? 'Organisation Applications & Directory'
                : section === 'users'
                  ? 'Users & Role Access Control'
                  : section === 'regions'
                    ? 'Region Hierarchy Manager'
                    : section === 'languages'
                      ? 'Multilingual Pack & Overrides'
                      : section === 'analytics'
                        ? 'Live Platform Queue Monitor'
                        : section === 'settings'
                          ? 'System Settings & Integrations'
                          : 'Audit & Security Logs'}
          </h1>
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
          <p className="text-sm text-slate-300">Loading platform administration...</p>
        ) : section === 'dashboard' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="ql-glass rounded-2xl p-5">
                <p className="text-xs text-slate-400">Approved Organisations</p>
                <p className="mt-1.5 text-2xl font-display font-bold font-mono tabular-nums text-white">
                  {data.metrics.approvedOrganisations}
                </p>
              </div>
              <div className="ql-pearl-glass rounded-2xl p-5">
                <p className="text-xs font-semibold text-slate-600">Pending Applications</p>
                <p className="mt-1.5 text-2xl font-display font-bold font-mono tabular-nums text-[#246BFD]">
                  {data.metrics.pendingApplications}
                </p>
              </div>
              <div className="ql-glass rounded-2xl p-5">
                <p className="text-xs text-slate-400">Registered Accounts</p>
                <p className="mt-1.5 text-2xl font-display font-bold font-mono tabular-nums text-white">
                  {data.metrics.totalUsers}
                </p>
              </div>
              <div className="ql-glass rounded-2xl p-5">
                <p className="text-xs text-slate-400">Total / Active Tokens</p>
                <p className="mt-1.5 text-2xl font-display font-bold font-mono tabular-nums text-white">
                  {data.metrics.totalBookings} / <span className="text-cyan-300">{data.metrics.activeQueues}</span>
                </p>
              </div>
            </div>

            {integrations && (
              <div className="ql-pearl-glass-soft rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                  <h2 className="text-sm font-display font-bold text-[#F2F6FF]">Live Runtime Integration Status</h2>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {Object.values(integrations).map((item) => (
                    <div key={item.label} className="rounded-xl border border-[#F2F6FF]/18 bg-[#0B1225]/80 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#F2F6FF]">{item.label}</span>
                        <span
                          className={
                            item.configured ? 'font-bold text-emerald-300' : 'font-semibold text-amber-300'
                          }
                        >
                          {item.configured ? 'Configured' : 'Not Configured'}
                        </span>
                      </div>
                      <p className="text-slate-300 mt-1">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : section === 'organisations' ? (
          <div className="space-y-6">
            <div className="ql-glass rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-display font-bold text-white">
                Pending & Reviewed Applications ({data.applications.length})
              </h2>
              {data.applications.length === 0 ? (
                <p className="text-xs text-slate-400">No organisation applications submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">
                          {app.organisationName}{' '}
                          <span className="text-cyan-300 font-medium">· {app.category}</span>
                        </p>
                        <p className="text-slate-300 mt-0.5">
                          Applicant: {app.ownerName} ({app.officialEmail}) · {app.locality}, {app.city}, {app.state}
                        </p>
                        <p className="text-slate-400 mt-0.5">
                          Status: <strong className="uppercase text-slate-200">{app.status}</strong> ·{' '}
                          {app.verificationDocNote}
                        </p>
                      </div>
                      {app.status !== 'approved' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReviewApp(app.id, 'approved')}
                            className="ql-neon-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold"
                          >
                            Approve &amp; Publish
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReviewApp(app.id, 'under_review')}
                            className="ql-btn-secondary px-3 py-2 rounded-lg font-semibold"
                          >
                            Mark Review
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmState({ kind: 'reject_app', id: app.id, name: app.organisationName })}
                            className="ql-btn-danger px-3 py-2 rounded-lg font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="ql-glass rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-display font-bold text-white">
                Organisations Directory ({data.organisations.length})
              </h2>
              {data.organisations.map((org) => (
                <div
                  key={org.id}
                  className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      {org.name} <span className="font-medium text-cyan-300">· {org.category}</span>
                    </p>
                    <p className="text-slate-400">
                      Owner: {org.ownerName} ({org.officialEmail}) · Status:{' '}
                      <strong className="uppercase text-slate-200">{org.status}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {org.status === 'approved' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmState({ kind: 'suspend_org', id: org.id, name: org.name })}
                        className="ql-btn-danger px-3 py-1.5 rounded-lg font-semibold"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleOrgStatus(org.id, 'approved')}
                        className="ql-btn-success px-3 py-1.5 rounded-lg font-semibold"
                      >
                        Activate
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : section === 'users' ? (
          <div className="ql-glass rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1225] border-b border-sky-400/18 text-slate-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Name & Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Organisation Assignment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/10 text-slate-200">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#0B1225]/55 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-bold text-white">{u.fullName}</p>
                      <p className="text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => void handleUserRole(u.id, e.target.value as UserRole, u.organisationId)}
                        className="ql-input px-2.5 py-1.5 rounded-lg text-xs"
                      >
                        <option value="customer">customer</option>
                        <option value="staff_operator">staff_operator</option>
                        <option value="organisation_admin">organisation_admin</option>
                        <option value="organisation_owner">organisation_owner</option>
                        <option value="platform_admin">platform_admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.organisationId || ''}
                        onChange={(e) => void handleUserRole(u.id, u.role, e.target.value)}
                        className="ql-input px-2.5 py-1.5 rounded-lg text-xs"
                      >
                        <option value="">None</option>
                        {data.organisations.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : section === 'regions' ? (
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={handleAddRegion} className="ql-glass rounded-2xl p-6 space-y-3.5 text-xs">
              <h2 className="text-sm font-display font-bold text-white">
                Add Country / State / District / City / Locality
              </h2>
              <input
                type="text"
                required
                value={countryName}
                onChange={(e) => setCountryName(e.target.value)}
                placeholder="Country (e.g., India)"
                className="ql-input w-full px-3 py-2 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State or UT Name"
                  className="ql-input px-3 py-2 rounded-lg"
                />
                <select
                  value={stateType}
                  onChange={(e) => setStateType(e.target.value as 'state' | 'union_territory')}
                  className="ql-input px-3 py-2 rounded-lg"
                >
                  <option value="state">State</option>
                  <option value="union_territory">Union Territory</option>
                </select>
              </div>
              <input
                type="text"
                value={districtName}
                onChange={(e) => setDistrictName(e.target.value)}
                placeholder="District Name"
                className="ql-input w-full px-3 py-2 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={cityName}
                  onChange={(e) => setCityName(e.target.value)}
                  placeholder="City / Town Name"
                  className="ql-input px-3 py-2 rounded-lg"
                />
                <input
                  type="text"
                  value={localityName}
                  onChange={(e) => setLocalityName(e.target.value)}
                  placeholder="Locality / Area"
                  className="ql-input px-3 py-2 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Region Entry
              </button>
            </form>

            <div className="ql-pearl-glass rounded-2xl p-6 space-y-3 text-xs">
              <h2 className="text-sm font-display font-bold text-[#0B1225]">Active India Coverage Summary</h2>
              <p className="text-slate-700">
                India includes <strong className="font-mono text-[#1D4ED8]">{indiaStatesCount}</strong> States and{' '}
                <strong className="font-mono text-[#1D4ED8]">{indiaUtsCount}</strong> Union Territories pre-seeded with
                real districts, cities, and localities.
              </p>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#0B1225]/10 border border-[#0B1225]/12 bg-white/60 rounded-xl">
                {india?.states.map((st) => (
                  <div key={st.id} className="px-3.5 py-2.5 flex items-center justify-between">
                    <span className="font-semibold text-[#0B1225]">{st.name}</span>
                    <span className="text-slate-600">
                      {st.type === 'union_territory' ? 'UT' : 'State'} · {st.districts.length} districts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : section === 'languages' ? (
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={handleSaveLangOverride} className="ql-glass rounded-2xl p-6 space-y-3.5 text-xs">
              <h2 className="text-sm font-display font-bold text-white">Add / Update Language Override</h2>
              <select
                value={langCode}
                onChange={(e) => setLangCode(e.target.value)}
                className="ql-input w-full px-3 py-2 rounded-lg"
              >
                {data.languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.nativeName})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={langKey}
                onChange={(e) => setLangKey(e.target.value)}
                placeholder="Translation key (e.g., hero.tagline)"
                className="ql-input w-full px-3 py-2 rounded-lg font-mono"
              />
              <input
                type="text"
                required
                value={langVal}
                onChange={(e) => setLangVal(e.target.value)}
                placeholder="Translated string value"
                className="ql-input w-full px-3 py-2 rounded-lg"
              />
              <button
                type="submit"
                disabled={busy}
                className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Override
              </button>
            </form>

            <div className="ql-glass rounded-2xl p-6 space-y-2.5 text-xs">
              <h2 className="text-sm font-display font-bold text-white">
                Supported Languages ({data.languages.length})
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {data.languages.map((l) => (
                  <div key={l.code} className="rounded-xl border border-sky-400/18 bg-[#0B1225]/75 p-2.5">
                    <p className="font-bold text-white">{l.nativeName}</p>
                    <p className="text-slate-400">
                      {l.name} ({l.code}) {l.dir === 'rtl' ? '· RTL' : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : section === 'analytics' ? (
          <div className="ql-glass rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-white">
              Live Active Platform Queue Tokens ({data.activeBookings.length})
            </h2>
            {data.activeBookings.length === 0 ? (
              <p className="text-xs text-slate-400">No active queue tokens across the platform right now.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-sky-400/15">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B1225] border-b border-sky-400/18 text-slate-400 uppercase">
                    <tr>
                      <th className="px-3.5 py-2.5">Token</th>
                      <th className="px-3.5 py-2.5">Organisation & Branch</th>
                      <th className="px-3.5 py-2.5">Service</th>
                      <th className="px-3.5 py-2.5">Pos / Wait</th>
                      <th className="px-3.5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-400/10 text-slate-200">
                    {data.activeBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-[#0B1225]/60 transition-colors">
                        <td className="px-3.5 py-2.5 font-mono font-bold text-cyan-300">{b.tokenNumber}</td>
                        <td className="px-3.5 py-2.5">
                          {b.organisationName} — {b.branchName}
                        </td>
                        <td className="px-3.5 py-2.5">{b.serviceName}</td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-300">
                          #{b.queuePosition} · {b.estimatedWaitMinutes}m
                        </td>
                        <td className="px-3.5 py-2.5 capitalize font-semibold text-white">
                          {b.status.replace('_', ' ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : section === 'settings' ? (
          <div className="max-w-2xl ql-glass rounded-2xl p-6 space-y-4 text-xs">
            <h2 className="text-base font-display font-bold text-white">Platform Configuration</h2>
            {[
              {
                key: 'allowPublicRegistration' as const,
                label: 'Allow Public Customer Registration',
                desc: 'Let new customers register accounts and book tokens directly.',
                checked: data.systemSettings.allowPublicRegistration,
              },
              {
                key: 'maintenanceMode' as const,
                label: 'Maintenance Mode',
                desc: 'Temporarily pause public bookings during scheduled maintenance.',
                checked: data.systemSettings.maintenanceMode,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-3 border-b border-sky-400/15 last:border-0"
              >
                <div>
                  <p className="font-semibold text-white">{item.label}</p>
                  <p className="text-slate-400 mt-0.5">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  disabled={busy}
                  onClick={() => void handleToggleSetting({ [item.key]: !item.checked })}
                  className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 active:scale-[0.98] ${
                    item.checked
                      ? 'border-cyan-400/60 bg-[#246BFD]/25 text-white'
                      : 'border-[#F2F6FF]/22 bg-[#0B1225] text-slate-300 hover:border-cyan-400/45 hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      item.checked ? 'bg-[#246BFD]' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        item.checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </span>
                  <span className="w-14 text-left">{item.checked ? 'Enabled' : 'Disabled'}</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="ql-glass rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1225] border-b border-sky-400/18 text-slate-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/10 text-slate-200">
                {data.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#0B1225]/55 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-white whitespace-nowrap">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td className="px-4 py-2.5 font-mono text-cyan-300 whitespace-nowrap">{log.action}</td>
                    <td className="px-4 py-2.5 text-slate-300">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.kind === 'reject_app' ? 'Reject Organisation Application?' : 'Suspend Organisation?'}
        description={
          confirmState?.kind === 'reject_app'
            ? `Reject the onboarding application for ${confirmState.name}? They will not be published in the public discovery directory.`
            : confirmState
              ? `Suspend ${confirmState.name}? Its branches will be hidden from public discovery until reactivated.`
              : ''
        }
        confirmLabel={confirmState?.kind === 'reject_app' ? 'Reject Application' : 'Suspend Organisation'}
        cancelLabel="Cancel"
        variant="danger"
        loading={busy}
        onConfirm={async () => {
          if (!confirmState) return;
          if (confirmState.kind === 'reject_app') {
            await handleReviewApp(confirmState.id, 'rejected');
          } else {
            await handleOrgStatus(confirmState.id, 'suspended');
          }
          setConfirmState(null);
        }}
        onCancel={() => setConfirmState(null)}
      />
    </DashboardShell>
  );
};
