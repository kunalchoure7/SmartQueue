import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Globe, Home, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SUPPORTED_LANGUAGES } from '../shared/i18n.ts';

export interface SidebarLink {
  label: string;
  to: string;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  portalTitle: string;
  portalSubtitle: string;
  links: SidebarLink[];
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  portalTitle,
  portalSubtitle,
  links,
  children,
}) => {
  const { user, language, setLanguage, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
  };

  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100 flex">
      {/* Desktop Futuristic Glass Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#060A17]/95 backdrop-blur-xl text-slate-200 shrink-0 border-r border-[#F2F6FF]/12">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-[#F2F6FF]/12">
          <Link to="/" className="flex items-center gap-2.5 text-[#F2F6FF] font-display font-bold text-lg">
            <span className="w-7 h-7 rounded-md bg-gradient-to-br from-[#246BFD] via-[#00D9FF] to-[#F2F6FF] flex items-center justify-center text-[#070B18] text-xs font-extrabold shadow-[0_0_14px_rgba(36,107,253,0.45)]">
              S
            </span>
            <span>SmartQueue</span>
          </Link>
        </div>
        <div className="px-5 py-4 border-b border-[#F2F6FF]/10">
          <p className="text-xs font-semibold text-cyan-300">{portalTitle}</p>
          <p className="text-xs text-slate-400 mt-0.5 truncate">{portalSubtitle}</p>
        </div>

        <nav aria-label={`${portalTitle} Navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {links.map((item) => {
            const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all active:scale-[0.98] ${
                  active
                    ? 'bg-gradient-to-r from-[#246BFD]/92 to-[#1D4ED8]/84 text-[#F2F6FF] border border-cyan-300/55 shadow-[inset_0_1px_0_rgba(242,246,255,0.28),0_4px_18px_rgba(36,107,253,0.4)] font-semibold'
                    : 'text-slate-300 hover:text-[#F2F6FF] hover:bg-[#F2F6FF]/10 hover:border-[#F2F6FF]/18 border border-transparent'
                }`}
              >
                <span className={`shrink-0 ${active ? 'text-[#F2F6FF]' : 'text-slate-400'}`} aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-blue-400/15 space-y-2">
          <Link
            to="/home"
            className="ql-btn-tertiary flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300"
          >
            <Home className="w-4 h-4 text-cyan-300/85" aria-hidden="true" />
            Public Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="ql-btn-secondary w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
          >
            <LogOut className="w-4 h-4 text-cyan-300" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-68 max-w-[85vw] bg-[#060A17] border-r border-blue-400/20 text-slate-200 flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-blue-400/15">
              <span className="text-white font-display font-bold truncate">SmartQueue · {portalTitle}</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close Navigation"
                title="Close Navigation"
                className="ql-icon-btn shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label={`${portalTitle} Mobile Navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {links.map((item) => {
                const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#246BFD] to-[#1D4ED8] text-white border border-cyan-300/55 font-semibold'
                        : 'text-slate-300 hover:bg-[#F2F6FF]/10 hover:text-white border border-transparent'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-blue-400/15 space-y-2">
              <Link
                to="/home"
                onClick={() => setSidebarOpen(false)}
                className="ql-btn-tertiary flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300"
              >
                <Home className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                Public Website
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="ql-btn-secondary w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
              >
                <LogOut className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/65 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-[#070B18]/82 backdrop-blur-xl border-b border-[#F2F6FF]/14 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Navigation"
              title="Open Navigation Menu"
              className="lg:hidden ql-icon-btn shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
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
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F2F6FF] truncate">{portalTitle}</p>
              <p className="text-xs text-slate-400 truncate">
                {user?.fullName}
                <span className="hidden sm:inline"> · {user?.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <Globe className="w-4 h-4 text-cyan-300/90 absolute left-2 sm:left-2.5 pointer-events-none" aria-hidden="true" />
              <select
                aria-label="Language"
                title="Change interface language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="ql-input max-w-[104px] sm:max-w-none truncate pl-7 sm:pl-8 py-1.5 text-xs font-medium rounded-lg"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
