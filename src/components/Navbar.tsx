import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Download, Globe, LogOut, Menu, Monitor, Smartphone, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SUPPORTED_LANGUAGES } from '../shared/i18n.ts';

export function getDashboardPathForRole(role?: string): string {
  switch (role) {
    case 'platform_admin':
      return '/admin/dashboard';
    case 'organisation_owner':
    case 'organisation_admin':
      return '/organisation/dashboard';
    case 'staff_operator':
      return '/staff/dashboard';
    default:
      return '/customer/dashboard';
  }
}

export const Navbar: React.FC = () => {
  const { user, language, setLanguage, t, logout, pwa } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const navItems = [
    { label: t('nav.home'), to: '/home' },
    { label: t('nav.howItWorks'), to: '/how-it-works' },
    { label: t('nav.organisations'), to: '/organisations' },
    { label: t('nav.features'), to: '/features' },
    { label: t('nav.liveBoard'), to: '/live-board' },
    { label: t('nav.accessibility'), to: '/accessibility' },
  ];

  // Close mobile drawer automatically on route navigation or Escape key
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen && !showInstallGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setShowInstallGuide(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, showInstallGuide]);

  const isActive = (to: string) => {
    if (to === '/home') return location.pathname === '/home';
    if (to === '/live-board') {
      return location.pathname === '/live-board' || location.pathname.startsWith('/live-board/');
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  const isLoginRoute = location.pathname === '/' || location.pathname === '/login' || location.pathname === '/signin';

  const handleGoBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(user ? getDashboardPathForRole(user.role) : '/');
    }
  };

  const handleInstallClick = async () => {
    setMobileOpen(false);
    if (pwa.isInstallable) {
      const accepted = await pwa.install();
      if (!accepted) {
        setShowInstallGuide(true);
      }
    } else {
      setShowInstallGuide(true);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#070B18]/86 backdrop-blur-xl border-b border-[#F2F6FF]/14 shadow-[inset_0_-1px_0_rgba(242,246,255,0.06),0_8px_32px_rgba(3,7,20,0.45)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Zone 1: Back Button (on sub-pages) + SmartQueue Logo */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
            {location.pathname !== '/' && (
              <button
                type="button"
                onClick={handleGoBack}
                aria-label="Go back to previous page"
                title="Go back to previous page"
                className="ql-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common.back')}</span>
              </button>
            )}
            <Link
              to={user ? getDashboardPathForRole(user.role) : '/'}
              title={user ? 'SmartQueue Dashboard' : 'SmartQueue Login'}
              className="flex items-center gap-2 text-[#F2F6FF] font-display font-bold text-lg sm:text-xl tracking-tight whitespace-nowrap shrink-0 group transition-opacity hover:opacity-90"
            >
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#246BFD] via-[#00D9FF] to-[#F2F6FF] flex items-center justify-center text-[#070B18] text-sm font-extrabold shadow-[0_0_18px_rgba(36,107,253,0.45)] group-hover:shadow-[0_0_24px_rgba(0,217,255,0.65)] transition-shadow">
                S
              </span>
              <span className="bg-gradient-to-r from-[#F2F6FF] via-[#DCE8FF] to-cyan-200 bg-clip-text text-transparent">
                SmartQueue
              </span>
            </Link>
          </div>

          {/* Zone 2: Desktop Primary Navigation Links */}
          <nav aria-label="Primary Navigation" className="hidden xl:flex items-center gap-4">
            {navItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`ql-nav-link text-sm font-medium whitespace-nowrap shrink-0 ${
                    active ? 'ql-nav-link-active' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Desktop Utility & Auth Actions */}
          <div className="hidden xl:flex items-center gap-2.5 shrink-0">
            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-cyan-300/90 absolute left-2.5 pointer-events-none" aria-hidden="true" />
              <select
                aria-label="Select Language"
                title="Change interface language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="ql-input pl-7 py-1.5 text-xs font-medium rounded-lg max-w-[112px] truncate"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                title="Install SmartQueue as an app"
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                Install App
              </button>
            )}

            {user ? (
              <>
                <Link
                  to={getDashboardPathForRole(user.role)}
                  className="ql-neon-btn px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label={t('nav.logout')}
                  title={t('nav.logout')}
                  className="ql-icon-btn"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  aria-current={isLoginRoute ? 'page' : undefined}
                  className={`ql-btn-tertiary px-3 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 ${
                    isLoginRoute ? 'text-white bg-[#F2F6FF]/10 border-[#00D9FF]/35' : ''
                  }`}
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  aria-current={location.pathname === '/register' ? 'page' : undefined}
                  className="ql-neon-btn px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  {t('nav.getStarted')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile & Tablet Controls + Hamburger */}
          <div className="flex xl:hidden items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-cyan-300/90 absolute left-2 pointer-events-none hidden sm:block" aria-hidden="true" />
              <select
                aria-label="Select Language"
                title="Change interface language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="ql-input max-w-[96px] sm:max-w-[116px] truncate pl-2 sm:pl-7 py-1.5 text-xs font-medium rounded-lg"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                title="Install SmartQueue App"
                className="hidden md:inline-flex ql-btn-secondary items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                Install App
              </button>
            )}

            {user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="ql-neon-btn px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                {t('nav.dashboard')}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex ql-btn-tertiary px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="ql-neon-btn px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  {t('nav.getStarted')}
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              title={mobileOpen ? 'Close menu' : 'Open menu'}
              className="ql-icon-btn"
            >
              {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Navigation Drawer */}
        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="xl:hidden border-t border-blue-400/18 bg-[#0B1225]/97 backdrop-blur-xl px-4 py-4 space-y-2 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-[0_24px_48px_rgba(3,7,20,0.75)]"
          >
            <nav aria-label="Mobile Navigation" className="space-y-1.5">
              {navItems.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[#246BFD]/35 to-[#00D9FF]/15 text-[#F2F6FF] border border-cyan-400/50 font-semibold'
                        : 'text-slate-200 hover:bg-[#F2F6FF]/8 hover:text-white border border-transparent'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span className="text-[11px] font-mono text-cyan-300">Current</span>}
                  </Link>
                );
              })}

              <Link
                to="/register-organisation"
                aria-current={location.pathname === '/register-organisation' ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  location.pathname === '/register-organisation'
                    ? 'bg-gradient-to-r from-[#246BFD]/35 to-[#00D9FF]/15 text-[#F2F6FF] border border-cyan-400/50 font-semibold'
                    : 'text-slate-200 hover:bg-[#F2F6FF]/8 hover:text-white border border-transparent'
                }`}
              >
                <span>{t('nav.registerOrg')}</span>
                {location.pathname === '/register-organisation' && (
                  <span className="text-[11px] font-mono text-cyan-300">Current</span>
                )}
              </Link>
            </nav>

            {!pwa.isInstalled && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="ql-btn-secondary w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold"
                >
                  <Download className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  Install SmartQueue App
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-blue-400/15 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to={getDashboardPathForRole(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl ql-neon-btn text-sm font-semibold"
                  >
                    {t('nav.dashboard')} ({user.fullName})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="ql-btn-secondary w-full text-center px-4 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="ql-btn-secondary text-center px-4 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="ql-neon-btn text-center px-4 py-2.5 rounded-xl text-sm font-semibold"
                  >
                    {t('nav.getStarted')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {!pwa.isOnline && (
        <div className="bg-amber-500/20 border-b border-amber-400/30 text-amber-200 text-xs font-medium text-center py-1.5 px-4 backdrop-blur-md">
          Offline Mode — Some real-time queue features will resume automatically once your connection returns.
        </div>
      )}

      {showInstallGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-app-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="ql-glass-strong rounded-2xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="install-app-title" className="text-lg font-display font-bold text-white">
                  Install SmartQueue App
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  Add SmartQueue to your device for instant token access, offline resilience, and full-screen queue tracking.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Close install instructions"
                className="ql-icon-btn shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pwa.isInstalled ? (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-4 flex items-center gap-3 text-sm text-emerald-200">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>SmartQueue is already installed on this device.</span>
              </div>
            ) : pwa.isIOS ? (
              <div className="rounded-xl bg-[#0B1225] border border-blue-400/20 p-4 space-y-2 text-sm text-slate-200">
                <p className="font-semibold text-cyan-300 flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  iPhone &amp; iPad (Safari)
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  <li>
                    Tap the <strong className="text-white">Share</strong> icon in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-white">Add</strong> to launch SmartQueue as an app.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#0B1225] border border-blue-400/20 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-cyan-300 flex items-center gap-2">
                    <Monitor className="w-4 h-4" />
                    Desktop (Chrome, Edge, Brave)
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Click the <strong className="text-white">Install</strong> icon in your browser&apos;s address bar, or open the browser menu and select <strong className="text-white">Install SmartQueue</strong>.
                  </p>
                </div>
                <div className="rounded-xl bg-[#0B1225] border border-blue-400/20 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-cyan-300 flex items-center gap-2">
                    <Smartphone className="w-4 h-4" />
                    Android &amp; Mobile Browsers
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Open your browser menu (<strong className="text-white">⋮</strong>) and tap{' '}
                    <strong className="text-white">Add to Home screen</strong> or{' '}
                    <strong className="text-white">Install app</strong>.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              {pwa.isInstallable && !pwa.isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    setShowInstallGuide(false);
                    void pwa.install();
                  }}
                  className="ql-neon-btn px-4 py-2 rounded-lg text-xs font-semibold"
                >
                  Install Now
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="ql-btn-secondary px-4 py-2 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
