import React from 'react';
import { Footer } from '../components/Footer.tsx';
import { Navbar } from '../components/Navbar.tsx';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 pb-24">
        <div className="ql-glass rounded-2xl p-8 sm:p-10 space-y-6">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">Legal &amp; Privacy</p>
          <h1 className="text-3xl font-display font-bold text-white">Privacy Policy</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            SmartQueue (developed by Team INNOV8) is designed with strict privacy minimization across digital token booking, reception displays, and QR verification workflows.
          </p>
          <section className="space-y-2.5 pt-2">
            <h2 className="text-lg font-display font-bold text-white">1. Data We Process</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              When you create an account or book a queue token, SmartQueue stores your name, email address, optional phone
              number, accessibility preferences, caregiver family profiles you explicitly add with consent, and booking
              timestamps required to operate live queues.
            </p>
          </section>
          <section className="space-y-2.5">
            <h2 className="text-lg font-display font-bold text-white">2. Public Displays &amp; QR Code Privacy</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Public live reception boards display only token numbers, service names, and counter labels — never customer
              names, email addresses, or phone numbers. Generated QR codes encode only cryptographically signed opaque
              verification identifiers and contain zero personally identifiable information.
            </p>
          </section>
          <section className="space-y-2.5">
            <h2 className="text-lg font-display font-bold text-white">3. Role-Based Access &amp; Audit Logging</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Staff operators and organisation managers can access only queue records belonging to their authorised
              organisation and branch. Platform administration actions are recorded in immutable audit logs.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const TermsPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 pb-24">
        <div className="ql-glass rounded-2xl p-8 sm:p-10 space-y-6">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">Legal &amp; Governance</p>
          <h1 className="text-3xl font-display font-bold text-white">Terms of Use</h1>
          <section className="space-y-2.5 pt-2">
            <h2 className="text-lg font-display font-bold text-white">1. Fair Queue Conduct</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Queue tokens are allocated atomically on a first-come, fair-interleaved basis. Duplicate simultaneous active
              bookings for the same service and date are prevented automatically. Senior citizen priority selections are
              subject to verification by branch reception staff.
            </p>
          </section>
          <section className="space-y-2.5">
            <h2 className="text-lg font-display font-bold text-white">2. Organisation Verification</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              All organisations applying to join SmartQueue remain hidden from public discovery until reviewed and approved
              by the Platform Administrator. Organisations are responsible for keeping operating hours, service checklists,
              and counter availability accurate.
            </p>
          </section>
          <section className="space-y-2.5">
            <h2 className="text-lg font-display font-bold text-white">3. Wait-Time Estimates</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Wait times and crowd indicators are derived from live queue counts, active counters, and historical completed
              service durations. Where insufficient historical data exists, SmartQueue states this transparently.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};
