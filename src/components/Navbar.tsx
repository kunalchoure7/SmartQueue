import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Globe, LogOut, Menu, X } from 'lucide-react';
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
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const navItems = [
    { label: t('nav.home'), to: '/' },
    { label: t('nav.howItWorks'), to: '/how-it-works' },
    { label: t('nav.organisations'), to: '/organisations' },
    { label: t('nav.features'), to: '/features' },
    { label: t('nav.liveBoard'), to: '/live-board/br-apex-bhopal' },
    { label: t('nav.accessibility'), to: '/accessibility' },
  ];

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    if (to.startsWith('/live-board')) return location.pathname.startsWith('/live-board');
    return location.pathname.startsWith(to);
  };

  const handleGoBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#070B18]/82 backdrop-blur-xl border-b border-[#F2F6FF]/14 shadow-[inset_0_-1px_0_rgba(242,246,255,0.06),0_8px_32px_rgba(3,7,20,0.45)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Back button (on sub-pages) + SmartQueue Logo */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            {location.pathname !== '/' && (
              <button
                type="button"
                onClick={handleGoBack}
                aria-label="Go back to previous page"
                title="Go back to previous page"
                className="ql-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}
            <Link
              to="/"
              title="SmartQueue Home"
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

          {/* Centre: Navigation Links */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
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

          {/* Right: Language Selector, Auth Actions */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <div className="relative flex items-center">
              <Globe className="w-4 h-4 text-cyan-300/90 absolute left-2.5 pointer-events-none" aria-hidden="true" />
              <select
                aria-label="Select Language"
                title="Change interface language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="ql-input pl-8 py-1.5 text-xs font-medium rounded-lg"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {!pwa.isInstalled && pwa.isInstallable && (
              <button
                type="button"
                onClick={() => void pwa.install()}
                title="Install SmartQueue as an app"
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                Install App
              </button>
            )}

            {!pwa.isInstalled && !pwa.isInstallable && pwa.isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                title="How to install SmartQueue on iOS"
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                Install
              </button>
            )}

            {user ? (
              <>
                <Link
                  to={getDashboardPathForRole(user.role)}
                  className="ql-neon-btn px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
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
                  className="ql-btn-tertiary px-3.5 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="ql-neon-btn px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0"
                >
                  {t('nav.getStarted')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile & Tablet Quick Auth + Hamburger */}
          <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 shrink-0">
            <select
              aria-label="Select Language"
              title="Change interface language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="ql-input max-w-[92px] sm:max-w-[110px] truncate pl-2 py-1.5 text-xs font-medium rounded-lg"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
            {user ? (
              <Link
                to={getDashboardPathForRole(user.role)}
                className="ql-neon-btn px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                {t('nav.dashboard')}
              </Link>
            ) : (
              <Link
                to="/login"
                className="ql-neon-btn px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                {t('nav.login')}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              title={mobileOpen ? 'Close menu' : 'Open menu'}
              className="ql-icon-btn"
            >
              {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-blue-400/15 bg-[#0B1225]/96 backdrop-blur-xl px-4 py-4 space-y-2 max-h-[calc(100dvh-4rem)] overflow-y-auto">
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
                  {active && <span className="text-[11px] font-mono text-cyan-300">Active</span>}
                </Link>
              );
            })}
            <Link
              to="/register-organisation"
              aria-current={location.pathname === '/register-organisation' ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                location.pathname === '/register-organisation'
                  ? 'bg-gradient-to-r from-[#246BFD]/35 to-[#00D9FF]/15 text-[#F2F6FF] border border-cyan-400/50 font-semibold'
                  : 'text-slate-200 hover:bg-[#F2F6FF]/8 hover:text-white border border-transparent'
              }`}
            >
              {t('nav.registerOrg')}
            </Link>

            {!pwa.isInstalled && pwa.isInstallable && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void pwa.install();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 text-cyan-200 text-sm font-semibold"
              >
                <Download className="w-4 h-4" />
                Install SmartQueue App
              </button>
            )}

            {!pwa.isInstalled && !pwa.isInstallable && pwa.isIOS && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setShowIOSGuide(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#F2F6FF]/22 bg-[#F2F6FF]/8 text-[#F2F6FF] text-sm font-semibold"
              >
                <Download className="w-4 h-4 text-cyan-300" />
                Add to iPhone Home Screen
              </button>
            )}

            <div className="pt-3 border-t border-blue-400/15 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to={getDashboardPathForRole(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-lg ql-neon-btn text-sm font-semibold"
                  >
                    {t('nav.dashboard')} ({user.fullName})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="ql-btn-secondary w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="ql-btn-secondary text-center px-4 py-2.5 rounded-lg text-sm font-semibold"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="ql-neon-btn text-center px-4 py-2.5 rounded-lg text-sm font-semibold"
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

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="ql-glass-strong rounded-2xl max-w-sm w-full p-6">
            <h3 className="text-lg font-bold text-white">Install SmartQueue on iOS</h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              1. Tap the <strong className="text-cyan-300">Share</strong> icon in Safari.<br />
              2. Scroll down and select <strong className="text-cyan-300">Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full py-2.5 rounded-lg ql-neon-btn text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
