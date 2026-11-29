import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, Radio, ShieldCheck } from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { HolographicCard3D } from '../components/FuturisticVisuals.tsx';
import { Navbar } from '../components/Navbar.tsx';

export const HowItWorksPage: React.FC = () => {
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
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 pb-24 space-y-14">
        <div>
          <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-2">
            SmartQueue Complete Guide · Team INNOV8
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            How SmartQueue Digital Queue Management Works
          </h1>
          <p className="mt-3 text-base text-slate-300 max-w-2xl leading-relaxed">
            A transparent walkthrough of the end-to-end journey for customers, families, counter staff, and multi-branch organisations.
          </p>
        </div>

        {/* Customer Guide */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-white">1. Customer &amp; Family Token Journey</h2>
          <div className="space-y-4">
            {customerSteps.map((s, idx) => (
              <HolographicCard3D key={s.num} delay={idx * 0.05} className="p-6 flex flex-col sm:flex-row gap-5">
                <div className="font-mono text-lg font-bold text-cyan-300 shrink-0">{s.num}</div>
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
          <h2 className="font-display text-2xl font-bold text-[#F2F6FF]">2. Organisation Verification &amp; Live Queue Operations</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <HolographicCard3D variant="pearl" className="p-6">
              <ShieldCheck className="w-6 h-6 text-[#246BFD] mb-3" />
              <h3 className="font-bold text-base text-[#0B1225]">Verification First</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Organisations apply with branch address and region details. Platform Administrators verify and approve applications before they appear publicly.
              </p>
            </HolographicCard3D>
            <HolographicCard3D variant="pearl" delay={0.05} className="p-6">
              <QrCode className="w-6 h-6 text-[#246BFD] mb-3" />
              <h3 className="font-bold text-base text-[#0B1225]">Unified Walk-In &amp; Online Queue</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Staff verify customer QR tokens, register physical walk-ins or touchscreen kiosk visitors, call next tokens, and record completions or no-shows.
              </p>
            </HolographicCard3D>
            <HolographicCard3D variant="pearl" delay={0.1} className="p-6">
              <Radio className="w-6 h-6 text-[#246BFD] mb-3" />
              <h3 className="font-bold text-base text-[#0B1225]">Instant Broadcasts</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Every staff update immediately syncs over WebSockets to reception Live Boards and connected customer tracking screens.
              </p>
            </HolographicCard3D>
          </div>
        </section>

        {/* Quick Links */}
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
              className="ql-neon-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Explore Organisations <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/customer/book"
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Book a Token
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};
