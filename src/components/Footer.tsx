import React from 'react';
import { Link } from 'react-router-dom';
import { Accessibility, Globe } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SUPPORTED_LANGUAGES } from '../shared/i18n.ts';

export const Footer: React.FC = () => {
  const { language, setLanguage, accessibility, updateAccessibility, t } = useApp();

  return (
    <footer className="bg-[#050814] text-slate-300 border-t border-[#F2F6FF]/14 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[220px] rounded-full bg-[#246BFD]/10 blur-3xl"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-24 sm:pb-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-[#F2F6FF] font-display font-bold text-xl hover:opacity-90 transition-opacity"
            >
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#246BFD] via-[#00D9FF] to-[#F2F6FF] flex items-center justify-center text-[#070B18] text-sm font-extrabold shadow-[0_0_16px_rgba(36,107,253,0.45)]">
                S
              </span>
              <span>SmartQueue</span>
            </Link>
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              {t('hero.title')} {t('hero.subtitle')}
            </p>
            <p className="text-xs font-medium text-cyan-300/90">
              Developed by Team INNOV8 · Smart Digital Queue Platform
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="relative inline-flex items-center">
                <Globe className="w-4 h-4 text-cyan-300/90 absolute left-2.5 pointer-events-none" aria-hidden="true" />
                <select
                  aria-label="Footer Language Selector"
                  title="Change interface language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="ql-input pl-8 py-2 text-xs font-medium rounded-lg"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.nativeName})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={accessibility.easyAccessMode}
                onClick={() => updateAccessibility({ easyAccessMode: !accessibility.easyAccessMode })}
                className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all active:scale-[0.98] ${
                  accessibility.easyAccessMode ? 'ql-neon-btn' : 'ql-btn-secondary'
                }`}
              >
                <Accessibility className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {t('common.easyAccess')}: {accessibility.easyAccessMode ? 'On' : 'Off'}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                    accessibility.easyAccessMode ? 'bg-[#070B18]/45 justify-end' : 'bg-slate-700 justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-[#F2F6FF] shadow-xs" />
                </span>
              </button>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/organisations" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('nav.organisations')}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('nav.howItWorks')}
                </Link>
              </li>
              <li>
                <Link to="/features" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('nav.features')}
                </Link>
              </li>
              <li>
                <Link to="/live-board/br-apex-bhopal" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('nav.liveBoard')}
                </Link>
              </li>
              <li>
                <Link to="/register-organisation" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('nav.registerOrg')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Portal Access & Inclusion */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Portal Login &amp; Legal</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/login?role=customer" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  Customer Login
                </Link>
              </li>
              <li>
                <Link to="/login?role=staff" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  Staff Operator Login
                </Link>
              </li>
              <li>
                <Link to="/login?role=organisation" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  Organisation Login
                </Link>
              </li>
              <li>
                <Link to="/login?role=admin" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  Platform Admin Login
                </Link>
              </li>
              <li className="pt-1 border-t border-blue-400/15">
                <Link to="/accessibility" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('nav.accessibility')}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('footer.privacy')}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-slate-300 hover:text-cyan-300 hover:underline underline-offset-4 transition-colors">
                  {t('footer.terms')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-blue-400/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} SmartQueue · Developed by Team INNOV8.</p>
          <p>Accessible · Multilingual · Region-Based Digital Queue Platform</p>
        </div>
      </div>
    </footer>
  );
};
