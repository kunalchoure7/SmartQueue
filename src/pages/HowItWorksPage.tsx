import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BellRing,
  Compass,
  ListChecks,
  QrCode,
  Radio,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { HolographicCard3D } from '../components/FuturisticVisuals.tsx';
import { MOTION_EASE, ScrollReveal } from '../components/MotionPrimitives.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { useApp } from '../context/AppContext.tsx';

export const HowItWorksPage: React.FC = () => {
  const { t } = useApp();

  const animatedFlowSteps = [
    {
      num: '01',
      title: 'Discover Organisation',
      desc: 'Filter approved hospitals, clinics, banks, and civic centres by State, District, City, Locality, or GPS distance.',
      icon: <Compass className="w-5 h-5 text-cyan-300" aria-hidden="true" />,
      to: '/organisations',
    },
    {
      num: '02',
      title: 'Select Service',
      desc: 'Pick the branch and exact service counter, check live crowd levels, and review the document checklist before leaving home.',
      icon: <ListChecks className="w-5 h-5 text-blue-300" aria-hidden="true" />,
      to: '/customer/book?stage=service',
    },
    {
      num: '03',
      title: 'Book Token',
      desc: 'Join today’s live queue or reserve an upcoming appointment slot for yourself, a parent, or a senior citizen.',
      icon: <Ticket className="w-5 h-5 text-cyan-300" aria-hidden="true" />,
      to: '/customer/book?stage=join',
    },
    {
      num: '04',
      title: 'Receive QR Code',
      desc: 'Receive an atomically allocated sequential token number paired with an HMAC-SHA256 signed QR verification pass.',
      icon: <QrCode className="w-5 h-5 text-violet-300" aria-hidden="true" />,
      to: '/customer/tokens',
    },
    {
      num: '05',
      title: 'Track Queue',
      desc: 'Watch live WebSocket updates showing Now Serving, customers ahead, and AI waiting-time estimates from home.',
      icon: <Radio className="w-5 h-5 text-cyan-300" aria-hidden="true" />,
      to: '/live-board',
    },
    {
      num: '06',
      title: 'Get Turn Notification',
      desc: 'Receive automatic in-app and browser alerts when 3 people remain ahead so you walk straight to the counter.',
      icon: <BellRing className="w-5 h-5 text-emerald-300" aria-hidden="true" />,
      to: '/customer/notifications',
    },
  ];

  const customerSteps = [
    {
      num: '01',
      title: 'Select Region & Approved Organisation',
      detail:
        'Start by selecting Country (India), State or Union Territory (all 28 States and 8 UTs supported), District, City, and Locality. Optionally enable location discovery to rank nearby approved branches by distance.',
    },
    {
      num: '02',
      title: 'Choose Branch, Service & Document Checklist',
      detail:
        'Review real-time branch queue load, open/closed operating hours, and smart branch recommendations. Select your service and inspect the organisation-configured checklist of required and optional documents.',
    },
    {
      num: '03',
      title: 'Assign Beneficiary & Priority Eligibility',
      detail:
        'Book for yourself or select a saved family member (parent, senior citizen, or dependant). When supported by the organisation, request Senior Citizen Priority handled under their fairness ratio and verified by staff.',
    },
    {
      num: '04',
      title: 'Receive Signed QR Token & Track Live',
      detail:
        'Our backend atomically allocates a unique sequential token number and generates a signed QR code containing zero personal information. Follow your live queue position on your phone and arrive right as your turn approaches.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 pb-24 space-y-16">
        <ScrollReveal className="max-w-3xl">
          <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-2">
            Remote Queue Flow · Team INNOV8
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            {t('how.title')}
          </h1>
          <p className="mt-3 text-base text-slate-300 leading-relaxed">
            Follow the connected six-step digital queue journey from discovering an approved organisation at home to walking straight to your counter when alerted.
          </p>
        </ScrollReveal>

        {/* 1. Connected Animated 6-Step Process Timeline */}
        <section className="space-y-8" aria-labelledby="animated-process-flow">
          <ScrollReveal>
            <h2 id="animated-process-flow" className="font-display text-2xl font-bold text-white">
              1. End-to-End SmartQueue Process Flow
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Discover Organisation → Select Service → Book Token → Receive QR Code → Track Queue → Get Turn Notification.
            </p>
          </ScrollReveal>

          <div className="relative">
            {/* Animated Vertical Spine on Mobile / Tablet and Connected Horizontal Track on Desktop */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.85, ease: MOTION_EASE }}
              style={{ transformOrigin: 'top' }}
              className="lg:hidden absolute left-6 top-6 bottom-6 w-[2px] bg-gradient-to-b from-[#246BFD] via-[#00D9FF] to-emerald-400/80 opacity-60"
            />
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.9, ease: MOTION_EASE }}
              style={{ transformOrigin: 'left' }}
              className="hidden lg:block absolute left-10 right-10 top-[52px] h-[2px] bg-gradient-to-r from-[#246BFD] via-[#00D9FF] to-emerald-400/80 opacity-60"
            />

            <ol className="grid grid-cols-1 lg:grid-cols-6 gap-5 relative z-10">
              {animatedFlowSteps.map((step, idx) => (
                <motion.li
                  key={step.num}
                  initial={{ opacity: 0, y: 32, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.48, delay: idx * 0.11, ease: MOTION_EASE }}
                  className="relative pl-14 lg:pl-0"
                >
                  {/* Animated Step Node */}
                  <div className="lg:flex lg:flex-col lg:items-center lg:mb-4">
                    <motion.div
                      initial={{ scale: 0.65, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.38, delay: idx * 0.11 + 0.06, ease: MOTION_EASE }}
                      className="absolute left-0 top-1 lg:static w-12 h-12 rounded-2xl bg-[#0B1225] border border-cyan-400/65 shadow-[0_0_26px_-6px_rgba(0,217,255,0.55)] flex items-center justify-center shrink-0"
                    >
                      {step.icon}
                    </motion.div>
                  </div>

                  {/* Step Content Card */}
                  <Link
                    to={step.to}
                    className="group block ql-glass ql-card-interactive rounded-2xl p-5 h-full"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums">
                        Step {step.num}
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-cyan-300/70 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-cyan-300"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-sm font-bold text-white group-hover:text-cyan-300 transition-colors leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">{step.desc}</p>
                  </Link>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Detailed Customer & Family Guide */}
        <section className="space-y-6">
          <ScrollReveal>
            <h2 className="font-display text-2xl font-bold text-white">2. Detailed Customer &amp; Family Token Journey</h2>
          </ScrollReveal>
          <div className="space-y-4">
            {customerSteps.map((s, idx) => (
              <HolographicCard3D key={s.num} delay={idx * 0.06} className="p-6 flex flex-col sm:flex-row gap-5">
                <div className="font-mono text-lg font-bold text-cyan-300 shrink-0 tabular-nums">{s.num}</div>
                <div>
                  <h3 className="font-display font-bold text-lg text-white">{s.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{s.detail}</p>
                </div>
              </HolographicCard3D>
            ))}
          </div>
        </section>

        {/* Organisation & Staff Workflow — Frosted Pearl White Info Panels */}
        <section className="space-y-6">
          <ScrollReveal>
            <h2 className="font-display text-2xl font-bold text-[#F2F6FF]">
              3. Organisation Verification &amp; Live Queue Operations
            </h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <HolographicCard3D variant="pearl" className="p-6">
              <ShieldCheck className="w-6 h-6 text-[#246BFD] mb-3" aria-hidden="true" />
              <h3 className="font-bold text-base text-[#0B1225]">Verification First</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Organisations apply with branch address and region details. Platform Administrators verify and approve applications before they appear publicly.
              </p>
            </HolographicCard3D>
            <HolographicCard3D variant="pearl" delay={0.06} className="p-6">
              <QrCode className="w-6 h-6 text-[#246BFD] mb-3" aria-hidden="true" />
              <h3 className="font-bold text-base text-[#0B1225]">Unified Walk-In &amp; Online Queue</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Staff verify customer QR tokens, register physical walk-ins or touchscreen kiosk visitors, call next tokens, and record completions or no-shows.
              </p>
            </HolographicCard3D>
            <HolographicCard3D variant="pearl" delay={0.12} className="p-6">
              <Radio className="w-6 h-6 text-[#246BFD] mb-3" aria-hidden="true" />
              <h3 className="font-bold text-base text-[#0B1225]">Instant Broadcasts</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Every staff update immediately syncs over WebSockets to reception Live Boards and connected customer tracking screens.
              </p>
            </HolographicCard3D>
          </div>
        </section>

        {/* Quick Links */}
        <ScrollReveal direction="scale">
          <section className="ql-glass-strong rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Start using SmartQueue right now</h2>
              <p className="text-sm text-slate-300 mt-1">
                Discover verified organisations in your city, preview a live reception board, or book your first token.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/organisations"
                className="ql-neon-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
              >
                Explore Organisations <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/customer/book"
                className="ql-btn-secondary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
              >
                Book a Token
              </Link>
              <Link
                to="/live-board"
                className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
              >
                Live Board
              </Link>
            </div>
          </section>
        </ScrollReveal>
      </main>
      <Footer />
    </div>
  );
};
