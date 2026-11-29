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
import { HolographicCard3D } from '../components/FuturisticVisuals.tsx';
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
  const categories: FeatureCategory[] = [
    {
      code: 'A',
      title: 'Smart Digital Queue',
      subtitle: 'Remote booking, atomic token allocation, and real-time queue transparency.',
      items: [
        { title: 'Online Token Booking', desc: '10-step region-aware booking flow with backend atomic token generation.', icon: <CalendarClock className="w-5 h-5 text-cyan-300" />, to: '/customer/book' },
        { title: 'QR Tokens', desc: 'Tamper-resistant HMAC-signed QR verification codes with zero personal data embedded.', icon: <QrCode className="w-5 h-5 text-cyan-300" />, to: '/customer/tokens' },
        { title: 'Live Queue Tracking', desc: 'WebSocket-powered live position updates with automatic periodic refresh fallback.', icon: <Radio className="w-5 h-5 text-cyan-300" />, to: '/customer/tokens' },
        { title: 'Waiting Time Estimation', desc: 'Calculated dynamically from people ahead, active counters, and service durations.', icon: <Clock className="w-5 h-5 text-cyan-300" />, to: '/organisations' },
        { title: 'Cancellation & Rescheduling', desc: 'Server-validated cancellation and slot rescheduling with full booking audit trails.', icon: <History className="w-5 h-5 text-cyan-300" />, to: '/customer/history' },
      ],
    },
    {
      code: 'B',
      title: 'AI-Powered Features',
      subtitle: 'Server-side AI intelligence with transparent fallbacks and zero hallucinated bookings.',
      items: [
        { title: 'SmartQueue AI Assistant', desc: 'Floating "Ask SmartQueue" helper aware of your active page, language, and tokens.', icon: <Bot className="w-5 h-5 text-violet-300" />, to: '/how-it-works' },
        { title: 'Crowd Prediction', desc: 'Classifies Low, Moderate, or High crowd based on live and historical queue data.', icon: <TrendingUp className="w-5 h-5 text-violet-300" />, to: '/organisations' },
        { title: 'Smart Branch Recommendations', desc: 'Ranks approved branches by location, distance, open hours, and queue load.', icon: <MapPin className="w-5 h-5 text-violet-300" />, to: '/organisations' },
        { title: 'Intelligent Wait-Time Estimation', desc: 'Combines historical completed visit times with real-time counter throughput.', icon: <Clock className="w-5 h-5 text-violet-300" />, to: '/organisations' },
        { title: 'Smart Notifications', desc: 'In-app, browser, and configurable external alert channels for turn updates.', icon: <Bell className="w-5 h-5 text-violet-300" />, to: '/customer/notifications' },
      ],
    },
    {
      code: 'C',
      title: 'Accessibility',
      subtitle: 'Inclusive tools built for senior citizens, caregivers, and multilingual India.',
      items: [
        { title: 'Senior Citizen Priority', desc: 'Fairness-ratio priority queuing with staff check-in verification.', icon: <UserCheck className="w-5 h-5 text-blue-300" />, to: '/customer/book' },
        { title: 'Voice Booking', desc: 'Speech recognition in supported browsers for Hindi & English with confirmation before booking.', icon: <Mic className="w-5 h-5 text-blue-300" />, to: '/customer/book' },
        { title: 'Multilingual Interface', desc: '12 complete Indian languages including RTL Urdu with persistent preference.', icon: <Globe className="w-5 h-5 text-blue-300" />, to: '/accessibility' },
        { title: 'Easy Access Mode', desc: 'Larger typography, high-contrast option, larger tap targets, and reduced motion.', icon: <Accessibility className="w-5 h-5 text-blue-300" />, to: '/accessibility' },
        { title: 'Family & Caregiver Booking', desc: 'Save dependant and parent profiles with consent controls and clear beneficiary display.', icon: <HeartHandshake className="w-5 h-5 text-blue-300" />, to: '/customer/family' },
      ],
    },
    {
      code: 'D',
      title: 'Customer Experience',
      subtitle: 'Everything customers need before, during, and after their service visit.',
      items: [
        { title: 'Booking History', desc: 'Filter Active, Upcoming, Completed, Cancelled, and Missed tokens anytime.', icon: <History className="w-5 h-5 text-cyan-300" />, to: '/customer/history' },
        { title: 'Feedback & Ratings', desc: 'Verified post-completion star ratings for service and waiting experience.', icon: <Star className="w-5 h-5 text-cyan-300" />, to: '/customer/feedback' },
        { title: 'Document Checklist', desc: 'Organisation-configured required & optional document preparation checklist.', icon: <CheckSquare className="w-5 h-5 text-cyan-300" />, to: '/customer/book' },
        { title: 'Notification Centre', desc: 'Manage channel preferences and track booking confirmations and recalls.', icon: <Bell className="w-5 h-5 text-cyan-300" />, to: '/customer/notifications' },
        { title: 'Digital Receipts', desc: 'Downloadable booking summaries and printable token slips from history.', icon: <FileText className="w-5 h-5 text-cyan-300" />, to: '/customer/history' },
      ],
    },
    {
      code: 'E',
      title: 'Organisation Management',
      subtitle: 'Multi-branch operational controls for hospitals, banks, clinics, and civic centres.',
      items: [
        { title: 'Multiple Branches', desc: 'Add regional branches with operating hours, holidays, and announcements.', icon: <Building2 className="w-5 h-5 text-violet-300" />, to: '/organisation/branches' },
        { title: 'Service & Counter Management', desc: 'Configure service durations, daily limits, checklists, and active counters.', icon: <LayoutDashboard className="w-5 h-5 text-violet-300" />, to: '/organisation/services' },
        { title: 'Staff Management', desc: 'Assign staff operators strictly to authorised branches and counters.', icon: <Users className="w-5 h-5 text-violet-300" />, to: '/organisation/staff' },
        { title: 'Walk-in & Kiosk Integration', desc: 'Serve physical walk-ins and self-service touchscreen kiosks in the same queue.', icon: <QrCode className="w-5 h-5 text-violet-300" />, to: '/kiosk/br-apex-bhopal' },
        { title: 'Public Live Board', desc: 'High-visibility reception TV display updating automatically with zero PII.', icon: <Radio className="w-5 h-5 text-violet-300" />, to: '/live-board/br-apex-bhopal' },
      ],
    },
    {
      code: 'F',
      title: 'Administration',
      subtitle: 'Platform-wide governance, verification, analytics, and audit transparency.',
      items: [
        { title: 'Reports & Exports', desc: 'Download genuine CSV and JSON reports directly from database records.', icon: <FileText className="w-5 h-5 text-blue-300" />, to: '/organisation/reports' },
        { title: 'Analytics', desc: 'Monitor completed bookings, wait times, peak hours, and branch throughput.', icon: <BarChart3 className="w-5 h-5 text-blue-300" />, to: '/admin/analytics' },
        { title: 'User Management', desc: 'Manage customer, organisation owner, staff, and admin role permissions.', icon: <Users className="w-5 h-5 text-blue-300" />, to: '/admin/users' },
        { title: 'Organisation Verification', desc: 'Review pending organisation applications before enabling public discovery.', icon: <ShieldCheck className="w-5 h-5 text-blue-300" />, to: '/admin/organisations' },
        { title: 'Queue Monitoring & Audit Logs', desc: 'Oversee live platform queues, integration readiness, and security logs.', icon: <Radio className="w-5 h-5 text-blue-300" />, to: '/admin/audit-logs' },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 pb-24 space-y-14">
        <div className="max-w-3xl">
          <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-2">
            Platform Capabilities · Team INNOV8
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Every Capability Inside SmartQueue
          </h1>
          <p className="mt-3 text-base text-slate-300 leading-relaxed">
            Explore all six platform pillars. Every capability below links directly to its working page inside SmartQueue.
          </p>
        </div>

        <div className="space-y-14">
          {categories.map((cat) => {
            const usePearl = cat.code === 'C';
            return (
              <section key={cat.code} className="space-y-5">
                <div className="border-b border-[#F2F6FF]/15 pb-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F2F6FF]">
                    <span className="font-mono text-cyan-300 mr-2">{cat.code}.</span>
                    {cat.title}
                  </h2>
                  <p className="text-sm text-slate-400">{cat.subtitle}</p>
                </div>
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
                          Open Feature <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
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
