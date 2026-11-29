import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { UserAccount } from '../shared/types.ts';

export type PortalLoginRole = 'customer' | 'staff' | 'organisation' | 'admin';

const ROLE_TABS: {
  id: PortalLoginRole;
  label: string;
  heading: string;
  subtitle: string;
  emailPlaceholder: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'customer',
    label: 'Customer',
    heading: 'Customer Sign In',
    subtitle: 'Book digital queue tokens, track live wait times, and manage family profiles.',
    emailPlaceholder: 'you@example.com',
    icon: <User className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'staff',
    label: 'Staff',
    heading: 'Staff Operator Sign In',
    subtitle: 'Access your assigned branch counter desk, call next tokens, and verify QR check-ins.',
    emailPlaceholder: 'staff@organisation.com',
    icon: <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'organisation',
    label: 'Organisation',
    heading: 'Organisation Admin Sign In',
    subtitle: 'Manage branches, services, counters, staff operators, and operational reports.',
    emailPlaceholder: 'admin@organisation.com',
    icon: <Building2 className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 'admin',
    label: 'Admin',
    heading: 'Platform Administrator Sign In',
    subtitle: 'Approve organisation applications, manage regions, languages, and platform audit logs.',
    emailPlaceholder: 'admin@smartqueue.com',
    icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

function getRoleHomePath(role: UserAccount['role']): string {
  if (role === 'platform_admin') return '/admin/dashboard';
  if (role === 'organisation_owner' || role === 'organisation_admin') return '/organisation/dashboard';
  if (role === 'staff_operator') return '/staff/dashboard';
  return '/customer/dashboard';
}

function formatRoleLabel(role: UserAccount['role']): string {
  switch (role) {
    case 'platform_admin':
      return 'Platform Administrator';
    case 'organisation_owner':
      return 'Organisation Owner';
    case 'organisation_admin':
      return 'Organisation Admin';
    case 'staff_operator':
      return 'Staff Operator';
    default:
      return 'Customer';
  }
}

export const LoginPage: React.FC<{ initialRole?: PortalLoginRole }> = ({ initialRole }) => {
  const { user, loginWithEmail, loginWithGoogle, claimBootstrapAdmin, logout } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawNext = searchParams.get('next');
  const nextPath = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;

  const queryRole = searchParams.get('role') as PortalLoginRole | null;
  const validRoles: PortalLoginRole[] = ['customer', 'staff', 'organisation', 'admin'];
  const resolvedInitialRole: PortalLoginRole =
    (queryRole && validRoles.includes(queryRole) ? queryRole : undefined) || initialRole || 'customer';

  const [selectedRole, setSelectedRole] = useState<PortalLoginRole>(resolvedInitialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // First-run Platform Admin claim state
  const [bootstrapInfo, setBootstrapInfo] = useState<{ adminEmail: string; adminPasswordClaimed: boolean } | null>(null);
  const [showClaimAdmin, setShowClaimAdmin] = useState(false);
  const [claimName, setClaimName] = useState('Platform Administrator');
  const [claimPassword, setClaimPassword] = useState('');

  // Forgot / Reset password state
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devResetCode, setDevResetCode] = useState<string | null>(null);
  const [resetStage, setResetStage] = useState<'request' | 'confirm'>('request');

  useEffect(() => {
    setSelectedRole(resolvedInitialRole);
  }, [resolvedInitialRole]);

  useEffect(() => {
    if (user && nextPath) {
      navigate(nextPath, { replace: true });
    }
  }, [user, navigate, nextPath]);

  useEffect(() => {
    void apiFetch<{ adminEmail: string; adminPasswordClaimed: boolean }>('/api/auth/bootstrap-status')
      .then((res) => setBootstrapInfo(res))
      .catch(() => {});
  }, []);

  const activeTab = ROLE_TABS.find((t) => t.id === selectedRole) ?? ROLE_TABS[0];

  const handleSelectRole = (role: PortalLoginRole) => {
    setSelectedRole(role);
    setError('');
    setInfo('');
    setShowReset(false);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('role', role);
    setSearchParams(nextParams, { replace: true });
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const signedIn = await loginWithEmail(email, password);
      navigate(nextPath || getRoleHomePath(signedIn.role), { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await loginWithGoogle();
      navigate(nextPath || getRoleHomePath(signedIn.role), { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Sign-In did not complete.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bootstrapInfo) return;
    setError('');
    setSubmitting(true);
    try {
      const adminUser = await claimBootstrapAdmin(bootstrapInfo.adminEmail, claimPassword, claimName);
      navigate(getRoleHomePath(adminUser.role), { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not complete initial administrator setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string; devResetCode?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: resetEmail },
      });
      setInfo(res.message);
      setDevResetCode(res.devResetCode ?? null);
      setResetStage('confirm');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: { email: resetEmail, code: resetCode, newPassword },
      });
      setInfo(res.message);
      setShowReset(false);
      setEmail(resetEmail);
      setResetStage('request');
      setDevResetCode(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12 pb-24 ql-grid-bg">
        <div className="w-full max-w-lg space-y-5">
          {/* Active Session Notice (never silently hides the login page) */}
          {user && (
            <div className="ql-glass rounded-2xl p-5 border border-cyan-400/35">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-mono uppercase tracking-wider text-cyan-300">Currently Signed In</p>
                  <p className="text-sm font-bold text-white truncate mt-0.5">{user.fullName}</p>
                  <p className="text-xs text-slate-300 truncate">
                    {user.email} · {formatRoleLabel(user.role)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={getRoleHomePath(user.role)}
                    className="ql-neon-btn px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
                  >
                    Open Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    Switch Account
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="ql-glass-strong rounded-2xl p-6 sm:p-8">
            {/* 4-Portal Role Selector */}
            {!showReset && (
              <div className="mb-6">
                <p className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400 mb-2">
                  Select Portal Role
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="tablist" aria-label="Portal login roles">
                  {ROLE_TABS.map((tab) => {
                    const active = selectedRole === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectRole(tab.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] ${
                          active
                            ? 'bg-gradient-to-r from-[#246BFD] to-[#1D4ED8] text-white border border-cyan-300/60 shadow-[0_4px_16px_rgba(36,107,253,0.4)]'
                            : 'bg-[#0B1225]/85 text-slate-300 border border-[#F2F6FF]/15 hover:border-cyan-400/45 hover:text-white'
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mb-6">
              <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
                SmartQueue Access
              </p>
              <h1 className="mt-1.5 text-2xl font-display font-bold text-white">
                {showReset ? 'Reset your password' : activeTab.heading}
              </h1>
              <p className="mt-1.5 text-sm text-slate-300">
                {showReset ? 'Request a 6-digit verification code to set a new password.' : activeTab.subtitle}
              </p>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-3 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {info && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-3.5 py-3 text-xs text-cyan-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{info}</span>
              </div>
            )}

            {!showReset ? (
              <>
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Email Address <span className="text-cyan-300">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={activeTab.emailPlaceholder}
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg ql-input"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-300">
                        Password <span className="text-cyan-300">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowReset(true);
                          setResetEmail(email);
                          setError('');
                        }}
                        className="ql-btn-tertiary px-1.5 py-0.5 rounded text-xs font-semibold"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg ql-input"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 rounded-xl ql-neon-btn inline-flex items-center justify-center gap-2 text-sm font-semibold"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {submitting ? 'Signing in...' : `Sign In as ${activeTab.label}`}
                  </button>
                </form>

                {selectedRole !== 'staff' && (
                  <>
                    <div className="my-5 flex items-center gap-3">
                      <div className="h-px flex-1 bg-blue-400/20" />
                      <span className="text-xs text-slate-400 font-medium">or</span>
                      <div className="h-px flex-1 bg-blue-400/20" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogle}
                      disabled={submitting}
                      className="ql-btn-secondary w-full py-2.5 px-4 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      Continue with Google
                    </button>
                  </>
                )}

                {selectedRole === 'customer' && (
                  <p className="mt-6 text-center text-xs text-slate-400">
                    New to SmartQueue?{' '}
                    <Link to="/register" className="font-semibold text-cyan-300 hover:text-white hover:underline transition-colors">
                      Create a free customer account
                    </Link>
                  </p>
                )}

                {selectedRole === 'staff' && (
                  <p className="mt-5 text-center text-xs text-slate-400 leading-relaxed">
                    Staff operator accounts are created and assigned to branch counters by your Organisation Administrator.
                  </p>
                )}

                {selectedRole === 'organisation' && (
                  <p className="mt-6 text-center text-xs text-slate-400">
                    New organisation?{' '}
                    <Link
                      to="/register-organisation"
                      className="font-semibold text-cyan-300 hover:text-white hover:underline transition-colors"
                    >
                      Register your organisation
                    </Link>
                  </p>
                )}

                {selectedRole === 'admin' && (
                  <p className="mt-5 text-center text-xs text-slate-400 leading-relaxed">
                    Platform Administrators can sign in with their configured Google account or email/password credential.
                  </p>
                )}
              </>
            ) : resetStage === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Account Email</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 px-4 rounded-xl ql-neon-btn inline-flex items-center justify-center gap-2 text-sm font-semibold"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Request Reset Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReset(false)}
                    className="ql-btn-secondary px-4 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    Back
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                {devResetCode && (
                  <div className="rounded-xl bg-[#0B1225] border border-cyan-400/30 p-3 text-xs text-slate-300">
                    Preview Reset Code (SMTP unset):{' '}
                    <span className="font-mono font-bold text-cyan-300 tabular-nums">{devResetCode}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    6-Digit Reset Code <span className="text-cyan-300">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3 py-2.5 text-sm font-mono rounded-lg ql-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    New Password (min 8 chars) <span className="text-cyan-300">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 px-4 rounded-xl ql-neon-btn inline-flex items-center justify-center gap-2 text-sm font-semibold"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Update Password
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowReset(false);
                      setResetStage('request');
                    }}
                    className="ql-btn-secondary px-4 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* First-Run Platform Administrator Password Claim */}
          {bootstrapInfo && !bootstrapInfo.adminPasswordClaimed && (
            <div className="ql-glass rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Initial Platform Administrator Setup</p>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    The configured administrator ({bootstrapInfo.adminEmail}) can sign in directly with Google above or
                    set an email/password credential once for local sign-in.
                  </p>
                  {!showClaimAdmin ? (
                    <button
                      type="button"
                      onClick={() => setShowClaimAdmin(true)}
                      className="ql-btn-tertiary mt-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Set Initial Admin Password
                    </button>
                  ) : (
                    <form onSubmit={handleClaimAdmin} className="mt-3 space-y-3">
                      <input
                        type="text"
                        value={claimName}
                        onChange={(e) => setClaimName(e.target.value)}
                        placeholder="Administrator Full Name"
                        className="w-full px-3 py-2 text-xs rounded-lg ql-input"
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={claimPassword}
                        onChange={(e) => setClaimPassword(e.target.value)}
                        placeholder="Create strong admin password (min 8 chars)"
                        className="w-full px-3 py-2 text-xs rounded-lg ql-input"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="ql-neon-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold"
                        >
                          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Claim Admin Account
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowClaimAdmin(false)}
                          className="ql-btn-tertiary px-3 py-2 rounded-lg text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { user, registerWithEmail, loginWithGoogle } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isSeniorCitizen, setIsSeniorCitizen] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdBanner, setCreatedBanner] = useState<{ code?: string; status: string } | null>(null);

  useEffect(() => {
    if (user && !createdBanner) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
  }, [user, navigate, createdBanner]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await registerWithEmail({ fullName, email, phone, password, isSeniorCitizen });
      if (res.devVerificationCode) {
        setCreatedBanner({ code: res.devVerificationCode, status: res.emailDeliveryStatus });
      } else {
        navigate('/customer/dashboard', { replace: true });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await loginWithGoogle();
      navigate(getRoleHomePath(signedIn.role), { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Sign-In did not complete.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12 pb-24 ql-grid-bg">
        <div className="w-full max-w-md ql-glass-strong rounded-2xl p-6 sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">Customer Account</p>
            <h1 className="mt-1.5 text-2xl font-display font-bold text-white">Create your SmartQueue account</h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Book digital tokens, save family profiles, and track live queues across approved organisations.
            </p>
          </div>

          {createdBanner ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/35 p-4 text-sm text-cyan-100">
                <p className="font-semibold text-white">Account created successfully</p>
                <p className="mt-1 text-xs leading-relaxed">
                  SMTP email delivery is not configured in this environment. You can verify your email inside Profile
                  settings using code:{' '}
                  <span className="font-mono font-bold text-cyan-300 tabular-nums">{createdBanner.code}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/customer/dashboard')}
                className="w-full py-2.5 px-4 rounded-xl ql-neon-btn text-sm font-semibold"
              >
                Continue to Customer Dashboard
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-3 text-xs text-rose-200">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Full Name <span className="text-cyan-300">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg ql-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Email Address <span className="text-cyan-300">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg ql-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Phone Number (Optional)</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg ql-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Password (min 8 chars) <span className="text-cyan-300">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-cyan-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg ql-input"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={isSeniorCitizen}
                    onChange={(e) => setIsSeniorCitizen(e.target.checked)}
                    className="mt-0.5 rounded border-blue-400/40 bg-[#0B1225] text-[#246BFD]"
                  />
                  <span>
                    I am a senior citizen (60+) and would like Senior Priority Queue options shown by default when
                    booking eligible services.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl ql-neon-btn inline-flex items-center justify-center gap-2 text-sm font-semibold"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-blue-400/20" />
                <span className="text-xs text-slate-400 font-medium">or</span>
                <div className="h-px flex-1 bg-blue-400/20" />
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting}
                className="ql-btn-secondary w-full py-2.5 px-4 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Sign Up with Google
              </button>

              <p className="mt-6 text-center text-xs text-slate-400">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-cyan-300 hover:text-white hover:underline transition-colors">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};
