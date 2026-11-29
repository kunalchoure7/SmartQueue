import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Accessibility,
  ArrowRight,
  Building2,
  Clock,
  Layers,
  MapPin,
  Radio,
  Route as RouteIcon,
  ShieldCheck,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { HolographicCard3D } from '../components/FuturisticVisuals.tsx';
import { HeroStoryAnimation } from '../components/HeroStoryAnimation.tsx';
import { CountUpStat, ScrollReveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { useApp } from '../context/AppContext.tsx';

export const LandingPage: React.FC = () => {
  const { user, t } = useApp();

  const overviewPillars = [
    {
      title: 'Real-Time Waiting Clarity',
      desc: 'Live WebSocket queue positions and transparent wait estimates computed from active counters and service throughput.',
      icon: <Clock className="w-5 h-5 text-cyan-300" aria-hidden="true" />,
    },
    {
      title: 'Region-First Discovery',
      desc: 'Filter verified branches across all 28 Indian States and 8 Union Territories down to district, city, and locality.',
      icon: <MapPin className="w-5 h-5 text-blue-300" aria-hidden="true" />,
    },
    {
      title: 'Signed QR & Role Security',
      desc: 'Atomic sequential token allocation with HMAC-SHA256 signed QR codes containing zero exposed personal data.',
      icon: <ShieldCheck className="w-5 h-5 text-violet-300" aria-hidden="true" />,
    },
  ];

  const pagePreviews = [
    {
      title: t('nav.howItWorks'),
      eyebrow: '4-Step Queue Flow',
      desc: 'Walk through the complete remote booking journey for customers, families, counter staff, and verified organisations.',
      cta: 'Explore How It Works',
      to: '/how-it-works',
      icon: <RouteIcon className="w-5 h-5 text-cyan-300" aria-hidden="true" />,
      variant: 'dark' as const,
      span: 'lg:col-span-4',
    },
    {
      title: t('nav.organisations'),
      eyebrow: '9 Service Sectors',
      desc: 'Browse approved hospitals, banks, civic centres, salons, and campus desks with live crowd levels and branch recommendations.',
      cta: 'Browse Organisations',
      to: '/organisations',
      icon: <Building2 className="w-5 h-5 text-[#246BFD]" aria-hidden="true" />,
      variant: 'pearl' as const,
      span: 'lg:col-span-4',
    },
    {
      title: t('nav.features'),
      eyebrow: '6 Platform Pillars',
      desc: 'Discover 30+ capabilities including AI assistance, document checklists, family booking, kiosk mode, and operational reports.',
      cta: 'View All Features',
      to: '/features',
      icon: <Layers className="w-5 h-5 text-violet-300" aria-hidden="true" />,
      variant: 'dark' as const,
      span: 'lg:col-span-4',
    },
    {
      title: t('nav.liveBoard'),
      eyebrow: 'Live Reception TV Display',
      desc: 'Watch real-time counter calls, upcoming tokens, estimated waits, and recently completed visits across active branches.',
      cta: 'Open Live Board',
      to: '/live-board',
      icon: <Radio className="w-5 h-5 text-cyan-300" aria-hidden="true" />,
      variant: 'dark' as const,
      span: 'lg:col-span-6',
    },
    {
      title: t('nav.accessibility'),
      eyebrow: '12 Languages & Inclusive Controls',
      desc: 'Customize font scaling, Easy Access Mode, high contrast, text-to-speech live alerts, keyboard shortcuts, and voice navigation.',
      cta: 'Open Accessibility Controls',
      to: '/accessibility',
      icon: <Accessibility className="w-5 h-5 text-[#246BFD]" aria-hidden="true" />,
      variant: 'pearl' as const,
      span: 'lg:col-span-6',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />

      <main className="flex-1 overflow-x-clip">
        {/* 1. Hero Section */}
        <section className="relative ql-grid-bg border-b border-blue-400/15">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[340px] rounded-full bg-[#246BFD]/16 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-28 right-1/5 w-[420px] h-[320px] rounded-full bg-[#8B5CF6]/14 blur-3xl"
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-20 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <p className="text-xs sm:text-sm font-semibold text-cyan-300 tracking-wide mb-3">
                  {t('hero.label')} · Developed by Team INNOV8
                </p>
                <h1 className="font-display font-extrabold text-white text-4xl sm:text-5xl lg:text-[3.35rem] leading-[1.08] tracking-tight">
                  {t('hero.title')}
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                  {t('hero.subtitle')}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    to={user ? '/customer/book' : '/register'}
                    className="ql-neon-btn inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
                  >
                    {t('hero.ctaToken')}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/organisations"
                    className="ql-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
                  >
                    {t('hero.ctaExplore')}
                  </Link>
                  {!user && (
                    <Link
                      to="/login"
                      className="ql-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
                    >
                      {t('nav.login')}
                    </Link>
                  )}
                  <Link
                    to="/register-organisation"
                    className="ql-btn-tertiary inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
                  >
                    {t('hero.ctaRegisterOrg')}
                  </Link>
                </div>

                <div className="mt-8 pt-6 border-t border-blue-400/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                  <span>Hospitals &amp; Clinics</span>
                  <span aria-hidden="true" className="text-blue-400/50">·</span>
                  <span>Banks &amp; Civic Centres</span>
                  <span aria-hidden="true" className="text-blue-400/50">·</span>
                  <span>28 States &amp; 8 Union Territories</span>
                  <span aria-hidden="true" className="text-blue-400/50">·</span>
                  <span>12 Languages</span>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6"
              >
                <HeroStoryAnimation />
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. Short Platform Overview */}
        <section className="bg-[#0B1225]/70 border-b border-blue-400/15 py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal className="max-w-2xl mb-10">
              <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-2">
                Platform Overview
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Engineered for Calm, Predictable Service Visits
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
                Unifying remote bookings, live reception displays, walk-in kiosks, and multilingual accessibility in one platform.
              </p>
            </ScrollReveal>

            <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {overviewPillars.map((pillar) => (
                <StaggerItem key={pillar.title}>
                  <div className="ql-glass-subtle ql-hover-lift rounded-2xl p-6 space-y-3 h-full">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center">
                      {pillar.icon}
                    </div>
                    <h3 className="font-display text-base font-bold text-white">{pillar.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{pillar.desc}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>

            {/* Count-Up Platform Statistics Strip */}
            <StaggerGroup className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Indian States Supported', value: 28, suffix: '' },
                { label: 'Union Territories', value: 8, suffix: '' },
                { label: 'Regional Languages', value: 12, suffix: '' },
                { label: 'Service Sectors', value: 9, suffix: '+' },
              ].map((stat) => (
                <StaggerItem key={stat.label}>
                  <div className="ql-glass ql-hover-lift rounded-2xl p-5 text-center">
                    <p className="font-display text-3xl sm:text-4xl font-extrabold font-mono text-cyan-300">
                      <CountUpStat value={stat.value} suffix={stat.suffix} />
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-slate-300">{stat.label}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>

        {/* 3. Dedicated Page Preview Cards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <ScrollReveal className="max-w-2xl mb-10">
            <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-2">
              Explore SmartQueue
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Everything Organised in Dedicated Workspaces
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
              Jump directly to the guide, live organisation directory, full capability suite, reception TV board, or accessibility controls.
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 ql-perspective">
            {pagePreviews.map((card, idx) => {
              const isPearl = card.variant === 'pearl';
              return (
                <Link key={card.to} to={card.to} className={`group block rounded-2xl ${card.span}`}>
                  <HolographicCard3D
                    interactive
                    variant={card.variant}
                    delay={idx * 0.04}
                    className="p-6 sm:p-7 h-full flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isPearl
                              ? 'bg-[#246BFD]/12 border border-[#246BFD]/25'
                              : 'bg-blue-500/15 border border-blue-400/25'
                          }`}
                        >
                          {card.icon}
                        </div>
                        <span
                          className={`text-xs font-mono font-medium ${
                            isPearl ? 'text-[#1D4ED8]' : 'text-cyan-300/90'
                          }`}
                        >
                          {card.eyebrow}
                        </span>
                      </div>
                      <h3
                        className={`font-display text-xl font-bold transition-colors ${
                          isPearl
                            ? 'text-[#0B1225] group-hover:text-[#246BFD]'
                            : 'text-[#F2F6FF] group-hover:text-cyan-300'
                        }`}
                      >
                        {card.title}
                      </h3>
                      <p
                        className={`mt-2 text-sm leading-relaxed ${
                          isPearl ? 'text-slate-700' : 'text-slate-300'
                        }`}
                      >
                        {card.desc}
                      </p>
                    </div>
                    <span
                      className={`mt-6 inline-flex items-center gap-1.5 text-sm font-semibold ${
                        isPearl ? 'text-[#1D4ED8]' : 'text-cyan-300'
                      }`}
                    >
                      {card.cta}
                      <ArrowRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </HolographicCard3D>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Call to Action */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-20">
          <ScrollReveal direction="scale">
          <div className="ql-glass-strong rounded-3xl p-8 sm:p-12 relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#246BFD]/25 blur-3xl"
            />
            <div className="relative z-10">
              <p className="text-xs font-mono font-semibold text-cyan-300 mb-2">SmartQueue · Team INNOV8</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Ready to leave physical waiting lines behind?
              </h2>
              <p className="mt-2 text-slate-300 max-w-xl text-sm sm:text-base">
                Create a free customer account to book digital queue tokens, or register your organisation for platform verification.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
              <Link
                to="/customer/book"
                className="ql-neon-btn px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
              >
                Get Your Token
              </Link>
              <Link
                to="/register-organisation"
                className="ql-btn-secondary px-5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
              >
                Register Your Organisation
              </Link>
            </div>
          </div>
          </ScrollReveal>
        </section>
      </main>

      <Footer />
    </div>
  );
};
