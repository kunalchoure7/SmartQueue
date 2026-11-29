import React from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Building2,
  CalendarClock,
  CheckSquare,
  Clock,
  FileText,
  Globe,
  HeartHandshake,
  History,
  LayoutDashboard,
  MapPin,
  Mic,
  QrCode,
  Radio,
  ShieldCheck,
  Star,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { HolographicCard3D, IndiaNetworkMapVisual } from '../components/FuturisticVisuals.tsx';
import { ScrollReveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives.tsx';
import { Navbar } from '../components/Navbar.tsx';

interface FeatureCardItem {
  title: string;
  desc: string;
  icon: React.ReactNode;
  to: string;
}

interface FeatureCategory {
  code: string;
  title: string;
  subtitle: string;
  items: FeatureCardItem[];
}

export const FeaturesPage: React.FC = () => {
  const featuredHighlights = [
    {
      title: 'Atomic QR Token Booking',
      desc: 'Backend-enforced sequential token numbers prevent duplicates during peak hours.',
      to: '/customer/book',
    },
    {
      title: 'Live Reception Boards & Kiosks',
      desc: 'Dedicated TV live boards and touchscreen self-service walk-in kiosks per branch.',
      to: '/live-board',
    },
    {
      title: 'Ask SmartQueue AI Assistant',
      desc: 'Context-aware guidance, voice intent parsing, and smart branch recommendations.',
      to: '/how-it-works',
    },
  ];

  const categories: FeatureCategory[] = [
    {
      code: 'A',
      title: 'Smart Digital Queue',
      subtitle: 'Remote booking, atomic token allocation, and real-time queue transparency.',
      items: [
        { title: 'Online Token Booking', desc: '10-step region-aware booking flow with backend atomic token generation.', icon: <CalendarClock className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/book' },
        { title: 'QR Tokens', desc: 'Tamper-resistant HMAC-signed QR verification codes with zero personal data embedded.', icon: <QrCode className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/tokens' },
        { title: 'Live Queue Tracking', desc: 'WebSocket-powered live position updates with automatic periodic refresh fallback.', icon: <Radio className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/tokens' },
        { title: 'Waiting Time Estimation', desc: 'Calculated dynamically from people ahead, active counters, and service durations.', icon: <Clock className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/organisations' },
        { title: 'Cancellation & Rescheduling', desc: 'Server-validated cancellation and slot rescheduling with full booking audit trails.', icon: <History className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/history' },
      ],
    },
    {
      code: 'B',
      title: 'AI-Powered Features',
      subtitle: 'Server-side AI intelligence with transparent fallbacks and zero hallucinated bookings.',
      items: [
        { title: 'SmartQueue AI Assistant', desc: 'Floating "Ask SmartQueue" helper aware of your active page, language, and tokens.', icon: <Bot className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/how-it-works' },
        { title: 'Crowd Prediction', desc: 'Classifies Low, Moderate, or High crowd based on live and historical queue data.', icon: <TrendingUp className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/organisations' },
        { title: 'Smart Branch Recommendations', desc: 'Ranks approved branches by location, distance, open hours, and queue load.', icon: <MapPin className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/organisations' },
        { title: 'Intelligent Wait-Time Estimation', desc: 'Combines historical completed visit times with real-time counter throughput.', icon: <Clock className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/organisations' },
        { title: 'Smart Notifications', desc: 'In-app, browser, and configurable external alert channels for turn updates.', icon: <Bell className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/customer/notifications' },
      ],
    },
    {
      code: 'C',
      title: 'Accessibility',
      subtitle: 'Inclusive tools built for senior citizens, caregivers, and multilingual India.',
      items: [
        { title: 'Senior Citizen Priority', desc: 'Fairness-ratio priority queuing with staff check-in verification.', icon: <UserCheck className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/customer/book' },
        { title: 'Voice Booking', desc: 'Speech recognition in supported browsers for Hindi & English with confirmation before booking.', icon: <Mic className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/customer/book' },
        { title: 'Multilingual Interface', desc: '12 complete Indian languages including RTL Urdu with persistent preference.', icon: <Globe className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/accessibility' },
        { title: 'Easy Access Mode', desc: 'Larger typography, high-contrast option, larger tap targets, and reduced motion.', icon: <Accessibility className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/accessibility' },
        { title: 'Family & Caregiver Booking', desc: 'Save dependant and parent profiles with consent controls and clear beneficiary display.', icon: <HeartHandshake className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/customer/family' },
      ],
    },
    {
      code: 'D',
      title: 'Customer Experience',
      subtitle: 'Everything customers need before, during, and after their service visit.',
      items: [
        { title: 'Booking History', desc: 'Filter Active, Upcoming, Completed, Cancelled, and Missed tokens anytime.', icon: <History className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/history' },
        { title: 'Feedback & Ratings', desc: 'Verified post-completion star ratings for service and waiting experience.', icon: <Star className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/feedback' },
        { title: 'Document Checklist', desc: 'Organisation-configured required & optional document preparation checklist.', icon: <CheckSquare className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/book' },
        { title: 'Notification Centre', desc: 'Manage channel preferences and track booking confirmations and recalls.', icon: <Bell className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/notifications' },
        { title: 'Digital Receipts', desc: 'Downloadable booking summaries and printable token slips from history.', icon: <FileText className="w-5 h-5 text-cyan-300" aria-hidden="true" />, to: '/customer/history' },
      ],
    },
    {
      code: 'E',
      title: 'Organisation Management',
      subtitle: 'Multi-branch operational controls for hospitals, banks, clinics, and civic centres.',
      items: [
        { title: 'Multiple Branches', desc: 'Add regional branches with operating hours, holidays, and announcements.', icon: <Building2 className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/organisation/branches' },
        { title: 'Service & Counter Management', desc: 'Configure service durations, daily limits, checklists, and active counters.', icon: <LayoutDashboard className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/organisation/services' },
        { title: 'Staff Management', desc: 'Assign staff operators strictly to authorised branches and counters.', icon: <Users className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/organisation/staff' },
        { title: 'Walk-in & Kiosk Integration', desc: 'Serve physical walk-ins and self-service touchscreen kiosks in the same queue.', icon: <QrCode className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/kiosk/br-apex-bhopal' },
        { title: 'Public Live Board', desc: 'High-visibility reception TV display updating automatically with zero PII.', icon: <Radio className="w-5 h-5 text-violet-300" aria-hidden="true" />, to: '/live-board' },
      ],
    },
    {
      code: 'F',
      title: 'Administration',
      subtitle: 'Platform-wide governance, verification, analytics, and audit transparency.',
      items: [
        { title: 'Reports & Exports', desc: 'Download genuine CSV and JSON reports directly from database records.', icon: <FileText className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/organisation/reports' },
        { title: 'Analytics', desc: 'Monitor completed bookings, wait times, peak hours, and branch throughput.', icon: <BarChart3 className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/admin/analytics' },
        { title: 'User Management', desc: 'Manage customer, organisation owner, staff, and admin role permissions.', icon: <Users className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/admin/users' },
        { title: 'Organisation Verification', desc: 'Review pending organisation applications before enabling public discovery.', icon: <ShieldCheck className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/admin/organisations' },
        { title: 'Queue Monitoring & Audit Logs', desc: 'Oversee live platform queues, integration readiness, and security logs.', icon: <Radio className="w-5 h-5 text-blue-300" aria-hidden="true" />, to: '/admin/audit-logs' },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 pb-24 space-y-16">
        <ScrollReveal className="max-w-3xl">
          <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-2">
            Platform Capabilities &amp; Benefits · Team INNOV8
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Every Capability Inside SmartQueue
          </h1>
          <p className="mt-3 text-base text-slate-300 leading-relaxed">
            Explore our core platform benefits, featured capabilities, and all six operational pillars. Every capability below links directly to its working page inside SmartQueue.
          </p>
        </ScrollReveal>

        {/* 1. Featured Capabilities Spotlight (moved from Homepage) */}
        <section className="space-y-6">
          <ScrollReveal>
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">Featured Capabilities</h2>
            <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
              Designed end-to-end for queue reliability, AI assistance, and multi-branch operations.
            </p>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredHighlights.map((item, idx) => {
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
                      Open <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </HolographicCard3D>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 2. Why Choose SmartQueue & Pan-India Regional Network (moved from Homepage) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <ScrollReveal>
              <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-1.5">
                Built for Scale Across India &amp; Beyond
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Why Choose SmartQueue?
              </h2>
              <p className="mt-2 text-slate-300 leading-relaxed">
                Engineered for real-time queue reliability across healthcare, banking, civic offices, retail desks, and appointment-based service centres.
              </p>
            </ScrollReveal>

            <StaggerGroup className="space-y-4">
              <StaggerItem>
                <div className="ql-glass-subtle ql-hover-lift rounded-xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-white">Real-Time Waiting Clarity</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      Live WebSocket queue updates and transparent wait estimates computed from active counters and service throughput—never random guesses.
                    </p>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="ql-glass-subtle ql-hover-lift rounded-xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-white">Region-First Discovery</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      Navigate every Indian State and Union Territory down to District, City, and Locality—or optionally locate nearby approved branches.
                    </p>
                  </div>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="ql-glass-subtle ql-hover-lift rounded-xl p-5 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-violet-300" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-white">Verified Organisations &amp; Signed QR Security</h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      Only platform-verified organisations accept bookings. Every token carries an HMAC-SHA256 signed QR code with zero exposed personal data.
                    </p>
                  </div>
                </div>
              </StaggerItem>
            </StaggerGroup>
          </div>

          <div className="lg:col-span-6">
            <IndiaNetworkMapVisual />
          </div>
        </section>

        {/* 3. Platform Benefits: Customers & Families vs Organisations & Staff (moved from Homepage) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <HolographicCard3D variant="pearl" className="p-8 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#246BFD]/12 border border-[#246BFD]/25 flex items-center justify-center mb-5">
                <HeartHandshake className="w-5 h-5 text-[#246BFD]" aria-hidden="true" />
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
                Book a Token Now <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login?role=customer"
                className="ql-btn-secondary-pearl inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
              >
                Customer Login
              </Link>
            </div>
          </HolographicCard3D>

          <HolographicCard3D delay={0.08} className="p-8 flex flex-col justify-between border-violet-400/25">
            <div>
              <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center mb-5">
                <Users className="w-5 h-5 text-violet-300" aria-hidden="true" />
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
                Register Your Organisation <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
                to="/live-board"
                className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
              >
                Preview Live Board
              </Link>
            </div>
          </HolographicCard3D>
        </section>

        {/* 4. Complete 6-Pillar Feature Directory */}
        <div className="space-y-14">
          {categories.map((cat) => {
            const usePearl = cat.code === 'C';
            return (
              <section key={cat.code} className="space-y-5">
                <ScrollReveal className="border-b border-[#F2F6FF]/15 pb-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F2F6FF]">
                    <span className="font-mono text-cyan-300 mr-2">{cat.code}.</span>
                    {cat.title}
                  </h2>
                  <p className="text-sm text-slate-400">{cat.subtitle}</p>
                </ScrollReveal>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {cat.items.map((item, idx) => (
                    <Link key={item.title} to={item.to} className="group block rounded-2xl">
                      <HolographicCard3D
                        interactive
                        variant={usePearl ? 'pearl' : 'dark'}
                        delay={idx * 0.03}
                        className="p-6 h-full flex flex-col justify-between"
                      >
                        <div>
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
                              usePearl
                                ? 'bg-[#0B1225] border border-[#246BFD]/30'
                                : 'bg-blue-500/15 border border-[#F2F6FF]/20'
                            }`}
                          >
                            {item.icon}
                          </div>
                          <h3
                            className={`font-display font-bold text-base transition-colors ${
                              usePearl
                                ? 'text-[#0B1225] group-hover:text-[#246BFD]'
                                : 'text-[#F2F6FF] group-hover:text-cyan-300'
                            }`}
                          >
                            {item.title}
                          </h3>
                          <p
                            className={`mt-2 text-sm leading-relaxed ${
                              usePearl ? 'text-slate-700' : 'text-slate-300'
                            }`}
                          >
                            {item.desc}
                          </p>
                        </div>
                        <span
                          className={`mt-4 inline-flex items-center gap-1 text-xs font-semibold ${
                            usePearl ? 'text-[#1D4ED8]' : 'text-cyan-300'
                          }`}
                        >
                          Open Feature{' '}
                          <ArrowRight
                            className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </HolographicCard3D>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
};
