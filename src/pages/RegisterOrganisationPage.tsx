import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { RegionSelector, type RegionSelection } from '../components/RegionSelector.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { OrganisationApplication } from '../shared/types.ts';

export const RegisterOrganisationPage: React.FC = () => {
  const { categories, user } = useApp();
  const [region, setRegion] = useState<RegionSelection>({
    country: 'India',
    state: '',
    district: '',
    city: '',
    locality: '',
  });
  const [form, setForm] = useState({
    organisationName: '',
    category: 'Hospitals',
    ownerName: user?.fullName || '',
    officialEmail: user?.email || '',
    contactNumber: '',
    address: '',
    description: '',
    verificationDocNote: '',
    lat: '',
    lng: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<OrganisationApplication | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!region.state || !region.district || !region.city || !region.locality) {
      setError('Please select Country, State/UT, District, City, and Locality.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ application: OrganisationApplication; message: string }>('/api/organisations/apply', {
        method: 'POST',
        body: {
          ...form,
          ...region,
          lat: form.lat ? Number(form.lat) : undefined,
          lng: form.lng ? Number(form.lng) : undefined,
        },
      });
      setSubmittedApp(res.application);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24">
        <div className="mb-8">
          <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-1">
            Organisation Onboarding
          </p>
          <h1 className="font-display text-3xl font-extrabold text-white tracking-tight">
            Register Your Organisation on SmartQueue
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-2xl">
            Apply to manage multi-branch digital queues, QR check-ins, walk-ins, live reception boards, and analytics. New organisations remain in <strong className="text-cyan-300">Pending</strong> status until verified and approved by a Platform Administrator.
          </p>
        </div>

        {submittedApp ? (
          <div className="ql-glass-strong rounded-2xl p-8 space-y-5">
            <div className="flex items-center gap-3 text-emerald-300">
              <CheckCircle2 className="w-7 h-7" />
              <h2 className="font-display text-xl font-bold text-white">Application Submitted for Verification</h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your application for <strong className="text-white">{submittedApp.organisationName}</strong> ({submittedApp.city}, {submittedApp.state}) has been recorded with status <strong className="font-mono uppercase text-cyan-300">{submittedApp.status}</strong>. It will become publicly bookable only after Platform Administrator approval.
            </p>
            <div className="p-4 rounded-xl bg-[#0B1225] border border-blue-400/20 text-xs font-mono text-slate-200 space-y-1">
              <div>Application ID: {submittedApp.id}</div>
              <div>Category: {submittedApp.category}</div>
              <div>Location: {submittedApp.locality}, {submittedApp.city}, {submittedApp.district}, {submittedApp.state}</div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/organisations"
                className="ql-neon-btn px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                Explore Approved Organisations
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedApp(null)}
                className="ql-btn-secondary px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                Submit Another Application
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="ql-glass rounded-2xl p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-sm text-rose-200">{error}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Organisation Name <span className="text-cyan-300">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={form.organisationName}
                  onChange={(e) => setForm({ ...form, organisationName: e.target.value })}
                  placeholder="e.g. Lifeline Multispecialty Hospital"
                  className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Organisation Category <span className="text-cyan-300">*</span>
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Owner / Authorised Representative <span className="text-cyan-300">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Official Email <span className="text-cyan-300">*</span>
                </label>
                <input
                  required
                  type="email"
                  value={form.officialEmail}
                  onChange={(e) => setForm({ ...form, officialEmail: e.target.value })}
                  placeholder="official@organisation.org"
                  className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Contact Number <span className="text-cyan-300">*</span>
                </label>
                <input
                  required
                  type="tel"
                  value={form.contactNumber}
                  onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  placeholder="+91 ..."
                  className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Verification Document Reference</label>
                <input
                  type="text"
                  value={form.verificationDocNote}
                  onChange={(e) => setForm({ ...form, verificationDocNote: e.target.value })}
                  placeholder="Registration / license number or note"
                  className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-blue-400/15">
              <h2 className="text-sm font-bold text-white mb-3">Primary Branch Region &amp; Address *</h2>
              <RegionSelector value={region} onChange={setRegion} requiredFields />
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Complete Branch Address *</label>
                  <input
                    required
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Building, street, landmark, postal code"
                    className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Latitude (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    placeholder="e.g. 23.2599"
                    className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Longitude (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: e.target.value })}
                    placeholder="e.g. 77.4126"
                    className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Organisation Description *</label>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your public services, departments, and typical queue operations..."
                className="w-full px-3.5 py-2.5 text-sm ql-input rounded-lg"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-blue-400/15">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Sign in first if you want this account promoted to Organisation Owner upon approval.</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="ql-neon-btn inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Submitting Application…' : 'Submit for Verification'}
              </button>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
};
