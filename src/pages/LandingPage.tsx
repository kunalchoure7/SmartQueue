import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Accessibility,
  ArrowRight,
  Building2,
  Clock,
  Globe,
  GraduationCap,
  HeartHandshake,
  Landmark,
  MapPin,
  Mic,
  QrCode,
  Radio,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import {
  HeroQueue3DScene,
  HolographicCard3D,
  IndiaNetworkMapVisual,
} from '../components/FuturisticVisuals.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { useApp } from '../context/AppContext.tsx';

export const LandingPage: React.FC = () => {
  const { user, t } = useApp();

  const steps = [
    {
      num: '01',
      title: t('how.step1'),
      desc: 'Filter by Country, State or Union Territory, District, City, and Locality to find verified organisations near you.',
      icon: <MapPin className="w-5 h-5 text-cyan-300" />,
    },
    {
      num: '02',
      title: t('how.step2'),
      desc: 'Pick the branch, required service, available time slot, and review the document checklist before leaving home.',
      icon: <Building2 className="w-5 h-5 text-blue-300" />,
    },
    {
      num: '03',
      title: t('how.step3'),
      desc: 'Receive an atomically generated queue token and verifiable QR code ready for reception check-in.',
      icon: <QrCode className="w-5 h-5 text-cyan-300" />,
    },
    {
      num: '04',
      title: t('how.step4'),
      desc: 'Follow live counter updates in real time and step inside only when your turn approaches.',
      icon: <Radio className="w-5 h-5 text-violet-300" />,
    },
  ];

  const supportedSectors = [
    { name: 'Hospitals & Clinics', desc: 'OPD consultations, diagnostics, labs & pharmacy desks', icon: <Stethoscope className="w-4 h-4 text-cyan-300" />, category: 'Hospitals' },
    { name: 'Banks', desc: 'Account services, KYC updates, loans & teller counters', icon: <Landmark className="w-4 h-4 text-blue-300" />, category: 'Banks' },
    { name: 'Government Offices', desc: 'Municipal records, civic Seva Kendras & public permits', icon: <Building2 className="w-4 h-4 text-violet-300" />, category: 'Government Offices' },
    { name: 'Salons & Spas', desc: 'Walk-in styling chairs, wellness & appointment desks', icon: <Scissors className="w-4 h-4 text-cyan-300" />, category: 'Salons' },
    { name: 'Restaurants', desc: 'Smart table waitlists & peak-hour dining check-ins', icon: <Utensils className="w-4 h-4 text-blue-300" />, category: 'Restaurants' },
    { name: 'Educational Institutions', desc: 'Admissions offices, fee counters & document verification', icon: <GraduationCap className="w-4 h-4 text-violet-300" />, category: 'Educational Institutions' },
    { name: 'Service Centres', desc: 'Electronics repairs, telecom, vehicle & warranty hubs', icon: <Wrench className="w-4 h-4 text-cyan-300" />, category: 'Service Centres' },
    { name: 'Shopping & Customer Facilities', desc: 'Retail billing desks, exchanges & customer helpdesks', icon: <ShoppingBag className="w-4 h-4 text-blue-300" />, category: 'Other Services' },
    { name: 'Appointment Organisations', desc: 'Clinics, studios, embassies & custom service queues', icon: <Clock className="w-4 h-4 text-violet-300" />, category: 'All' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />

      <main className="flex-1 overflow-x-clip">
        {/* Hero Section — Futuristic 3D Holographic Showcase */}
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
              {/* Left Side */}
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
                    <ArrowRight className="w-4 h-4" />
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

              {/* Right Side — Interactive 3D Holographic Queue Showcase */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6"
              >
                <HeroQueue3DScene />
              </motion.div>
            </div>
          </div>
        </section>

        {/* 1. How It Works */}
        <section className="bg-[#0B1225]/70 border-b border-blue-400/15 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-1.5">
                  Remote Queue Flow
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {t('how.title')}
                </h2>
                <p className="mt-2 text-slate-300 max-w-2xl">
                  Four structured steps from finding an approved branch to checking in at the counter.
                </p>
              </div>
              <Link
                to="/how-it-works"
                className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
              >
                {t('how.readGuide')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 ql-perspective">
              {steps.map((step, idx) => (
                <HolographicCard3D key={step.num} delay={idx * 0.06} className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <span className="font-mono text-sm font-bold text-cyan-300">{step.num}</span>
                      <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center">
                        {step.icon}
                      </div>
                    </div>
                    <h3 className="font-display text-base font-bold text-white leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{step.desc}</p>
                  </div>
                </HolographicCard3D>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Pan-India Regional Network & Why Choose SmartQueue */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-1.5">
                  Built for Scale Across India &amp; Beyond
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Why Choose SmartQueue?
                </h2>
                <p className="mt-2 text-slate-300 leading-relaxed">
                  Engineered for real-time queue reliability across healthcare, banking, civic offices, retail desks, and appointment-based service centres.
                </p>
              </div>

              <div className="space-y-4">
                <div className="ql-glass-subtle rounded-xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-white">Real-Time Waiting Clarity</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      Live WebSocket queue updates and transparent wait estimates computed from active counters and service throughput—never random guesses.
                    </p>
                  </div>
                </div>

                <div className="ql-glass-subtle rounded-xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-white">Region-First Discovery</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      Navigate every Indian State and Union Territory down to District, City, and Locality—or optionally locate nearby approved branches.
                    </p>
                  </div>
                </div>

                <div className="ql-glass-subtle rounded-xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-violet-300" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-white">Verified Organisations &amp; Signed QR Security</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      Only platform-verified organisations accept bookings. Every token carries an HMAC-SHA256 signed QR code with zero exposed personal data.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <IndiaNetworkMapVisual />
            </div>
          </div>
        </section>

        {/* 3. Supported Sectors Grid (All 9 Sectors) */}
        <section className="bg-[#0B1225]/70 border-y border-blue-400/15 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-1.5">
                  Multi-Sector Architecture
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Designed for Every Service Environment
                </h2>
                <p className="mt-2 text-slate-300 max-w-2xl">
                  From busy hospital OPDs and bank branches to civic offices, salons, restaurants, and campus desks.
                </p>
              </div>
              <Link
                to="/organisations"
                className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
              >
                Browse Organisations <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {supportedSectors.map((sec, idx) => (
                <Link
                  key={sec.name}
                  to={sec.category === 'All' ? '/organisations' : `/organisations?category=${encodeURIComponent(sec.category)}`}
                  className="group block rounded-2xl"
                >
                  <HolographicCard3D interactive delay={idx * 0.03} className="p-5 h-full">
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center shrink-0">
                        {sec.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                            {sec.name}
                          </h3>
                          <ArrowRight className="w-3.5 h-3.5 text-cyan-300/60 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">{sec.desc}</p>
                      </div>
                    </div>
                  </HolographicCard3D>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 4. For Customers & Families / For Organisations & Staff */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* For Customers and Families — Frosted Pearl White Glass Panel */}
            <HolographicCard3D variant="pearl" className="p-8 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#246BFD]/12 border border-[#246BFD]/25 flex items-center justify-center mb-5">
                  <HeartHandshake className="w-5 h-5 text-[#246BFD]" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#0B1225]">For Customers and Families</h2>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                  Save hours in waiting rooms while booking effortlessly for yourself, parents, or dependants.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-800">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#246BFD] mt-0.5">01</span>
                    <span>Book remote tokens with pre-visit document checklists configured by each organisation.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#246BFD] mt-0.5">02</span>
                    <span>Manage family caregiver profiles and request Senior Citizen Priority where supported.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#246BFD] mt-0.5">03</span>
                    <span>Cancel or reschedule eligible visits, download digital receipts, and share verified feedback.</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8 pt-5 border-t border-[#0B1225]/12 flex flex-wrap items-center gap-3">
                <Link
                  to="/customer/book"
                  className="ql-btn-tertiary-pearl inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
                >
                  Book a Token Now <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login?role=customer"
                  className="ql-btn-secondary-pearl inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Customer Login
                </Link>
              </div>
            </HolographicCard3D>

            {/* For Organisations and Staff */}
            <HolographicCard3D delay={0.08} className="p-8 flex flex-col justify-between border-violet-400/25">
              <div>
                <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center mb-5">
                  <Users className="w-5 h-5 text-violet-300" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">For Organisations and Staff</h2>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Unify online bookings, self-service kiosk walk-ins, counter staff workflows, and lobby TV displays.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-200">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-violet-300 mt-0.5">01</span>
                    <span>Manage multiple branches, services, counters, staff assignments, and operating hours.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-violet-300 mt-0.5">02</span>
                    <span>Call next tokens, verify QR check-ins, manage walk-ins, and apply fair senior priority ratios.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-violet-300 mt-0.5">03</span>
                    <span>Display real-time reception Live Boards and export daily CSV/JSON operational reports.</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8 pt-5 border-t border-blue-400/15 flex flex-wrap items-center gap-3">
                <Link
                  to="/register-organisation"
                  className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
                >
                  Register Your Organisation <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login?role=organisation"
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Organisation Login
                </Link>
                <Link
                  to="/login?role=staff"
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Staff Login
                </Link>
                <Link
                  to="/live-board/br-apex-bhopal"
                  className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                  Preview Live Board
                </Link>
              </div>
            </HolographicCard3D>
          </div>
        </section>

        {/* 5. Featured Capabilities */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Featured Capabilities
              </h2>
              <p className="mt-2 text-slate-300 max-w-2xl">
                Designed end-to-end for queue reliability, AI assistance, and multi-branch operations.
              </p>
            </div>
            <Link
              to="/features"
              className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
            >
              Explore All Features <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                title: 'Atomic QR Token Booking',
                desc: 'Backend-enforced sequential token numbers prevent duplicates during peak hours.',
                to: '/customer/book',
              },
              {
                title: 'Live Reception Boards & Kiosks',
                desc: 'Dedicated TV live boards and touchscreen self-service walk-in kiosks per branch.',
                to: '/live-board/br-apex-bhopal',
              },
              {
                title: 'Ask SmartQueue AI Assistant',
                desc: 'Context-aware guidance, voice intent parsing, and smart branch recommendations.',
                to: '/features',
              },
            ].map((item, idx) => {
              const isPearl = idx === 1;
              return (
                <Link key={item.title} to={item.to} className="group block rounded-2xl">
                  <HolographicCard3D
                    interactive
                    variant={isPearl ? 'pearl' : 'dark'}
                    delay={idx * 0.05}
                    className="p-6 h-full flex flex-col justify-between"
                  >
                    <div>
                      <h3
                        className={`font-display font-bold text-base transition-colors ${
                          isPearl
                            ? 'text-[#0B1225] group-hover:text-[#246BFD]'
                            : 'text-[#F2F6FF] group-hover:text-cyan-300'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p
                        className={`mt-2 text-sm leading-relaxed ${
                          isPearl ? 'text-slate-700' : 'text-slate-300'
                        }`}
                      >
                        {item.desc}
                      </p>
                    </div>
                    <span
                      className={`mt-4 inline-flex items-center gap-1 text-xs font-semibold ${
                        isPearl ? 'text-[#1D4ED8]' : 'text-cyan-300'
                      }`}
                    >
                      Open <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </HolographicCard3D>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 6. Accessibility and Inclusion */}
        <section className="bg-[#0B1225]/80 border-y border-blue-400/15 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Accessibility and Inclusion by Design
              </h2>
              <p className="mt-3 text-slate-300 leading-relaxed max-w-2xl">
                SmartQueue is engineered for senior citizens, first-time digital visitors, and multilingual communities across India—supporting Easy Access Mode, 12 languages including right-to-left Urdu, keyboard navigation, and voice-assisted booking where browsers support speech recognition.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/accessibility"
                  className="ql-neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
                >
                  <Accessibility className="w-4 h-4" />
                  Open Accessibility Controls
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="ql-pearl-glass rounded-2xl p-5">
                <Globe className="w-5 h-5 text-[#246BFD] mb-2.5" />
                <h3 className="font-semibold text-sm text-[#0B1225]">12 Regional Languages</h3>
                <p className="text-xs text-slate-700 mt-1">Hindi, Bengali, Marathi, Tamil, Telugu, Urdu (RTL), and more.</p>
              </div>
              <div className="ql-pearl-glass rounded-2xl p-5">
                <Mic className="w-5 h-5 text-[#246BFD] mb-2.5" />
                <h3 className="font-semibold text-sm text-[#0B1225]">Voice-Assisted Booking</h3>
                <p className="text-xs text-slate-700 mt-1">Speak your city and service with manual confirmation before booking.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Call to Action */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="ql-glass-strong rounded-3xl p-8 sm:p-12 relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#246BFD]/25 blur-3xl"
            />
            <div className="relative z-10">
              <p className="text-xs font-mono font-semibold text-cyan-300 mb-2">SMARTQUEUE · TEAM INNOV8</p>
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
        </section>
      </main>

      <Footer />
    </div>
  );
};
