import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Clock,
  GraduationCap,
  Landmark,
  MapPin,
  Monitor,
  Radio,
  Scissors,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Stethoscope,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Footer } from '../components/Footer.tsx';
import { HolographicCard3D } from '../components/FuturisticVisuals.tsx';
import { MOTION_EASE, ScrollReveal } from '../components/MotionPrimitives.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { RegionSelector, type RegionSelection } from '../components/RegionSelector.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { CrowdPredictionResult, OrganisationItem, ServiceItem } from '../shared/types.ts';

interface EnrichedBranch {
  id: string;
  name: string;
  state: string;
  district: string;
  city: string;
  locality: string;
  address: string;
  crowd: CrowdPredictionResult;
  openStatus: { open: boolean; label: string };
  services: ServiceItem[];
  distanceKm: number | null;
}

interface EnrichedOrganisation extends OrganisationItem {
  branches: EnrichedBranch[];
  serviceCount: number;
  totalWaiting: number;
  minEstimatedWait: number | null;
  minDistanceKm: number | null;
  avgRating: number | null;
  reviewCount: number;
  hasOpenBranch: boolean;
}

interface BranchRecommendation {
  organisationId?: string;
  branch: EnrichedBranch;
  organisationName: string;
  organisationCategory: string;
  distanceKm: number | null;
  crowd: CrowdPredictionResult;
  openStatus: { open: boolean; label: string };
  recommendationReason: string;
}

const SUPPORTED_SECTORS = [
  { name: 'Hospitals & Clinics', desc: 'OPD consultations, diagnostics, labs & pharmacy desks', icon: <Stethoscope className="w-4 h-4 text-cyan-300" aria-hidden="true" />, category: 'Hospitals' },
  { name: 'Banks', desc: 'Account services, KYC updates, loans & teller counters', icon: <Landmark className="w-4 h-4 text-blue-300" aria-hidden="true" />, category: 'Banks' },
  { name: 'Government Offices', desc: 'Municipal records, civic Seva Kendras & public permits', icon: <Building2 className="w-4 h-4 text-violet-300" aria-hidden="true" />, category: 'Government Offices' },
  { name: 'Salons & Spas', desc: 'Walk-in styling chairs, wellness & appointment desks', icon: <Scissors className="w-4 h-4 text-cyan-300" aria-hidden="true" />, category: 'Salons' },
  { name: 'Restaurants', desc: 'Smart table waitlists & peak-hour dining check-ins', icon: <Utensils className="w-4 h-4 text-blue-300" aria-hidden="true" />, category: 'Restaurants' },
  { name: 'Educational Institutions', desc: 'Admissions offices, fee counters & document verification', icon: <GraduationCap className="w-4 h-4 text-violet-300" aria-hidden="true" />, category: 'Educational Institutions' },
  { name: 'Service Centres', desc: 'Electronics repairs, telecom, vehicle & warranty hubs', icon: <Wrench className="w-4 h-4 text-cyan-300" aria-hidden="true" />, category: 'Service Centres' },
  { name: 'Shopping & Customer Facilities', desc: 'Retail billing desks, exchanges & customer helpdesks', icon: <ShoppingBag className="w-4 h-4 text-blue-300" aria-hidden="true" />, category: 'Other Services' },
  { name: 'Appointment Organisations', desc: 'Clinics, studios, embassies & custom service queues', icon: <Clock className="w-4 h-4 text-violet-300" aria-hidden="true" />, category: 'All' },
];

export const OrganisationsPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { categories } = useApp();
  const [searchParams] = useSearchParams();

  const [region, setRegion] = useState<RegionSelection>({
    country: 'India',
    state: searchParams.get('state') || '',
    district: searchParams.get('district') || '',
    city: searchParams.get('city') || '',
    locality: searchParams.get('locality') || '',
  });
  const [category, setCategory] = useState<string>(searchParams.get('category') || 'All');
  const [query, setQuery] = useState<string>(searchParams.get('q') || '');
  const [sort, setSort] = useState<string>('wait_asc');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [organisations, setOrganisations] = useState<EnrichedOrganisation[]>([]);
  const [recommendations, setRecommendations] = useState<BranchRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) {
      setCategory(paramCat);
    }
  }, [searchParams]);

  const loadDiscovery = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (region.country) params.set('country', region.country);
      if (region.state) params.set('state', region.state);
      if (region.district) params.set('district', region.district);
      if (region.city) params.set('city', region.city);
      if (region.locality) params.set('locality', region.locality);
      if (category && category !== 'All') params.set('category', category);
      if (query.trim()) params.set('q', query.trim());
      if (coords) {
        params.set('lat', String(coords.lat));
        params.set('lng', String(coords.lng));
      }
      if (sort) params.set('sort', sort);

      const [orgRes, recRes] = await Promise.all([
        apiFetch<{ organisations: EnrichedOrganisation[] }>(`/api/organisations?${params.toString()}`),
        apiFetch<{ recommendations: BranchRecommendation[] }>(`/api/recommendations?${params.toString()}`),
      ]);
      setOrganisations(orgRes.organisations);
      setRecommendations(recRes.recommendations.slice(0, 3));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load organisations.');
    } finally {
      setLoading(false);
    }
  }, [region, category, query, sort, coords]);

  useEffect(() => {
    void loadDiscovery();
  }, [loadDiscovery]);

  const handleSectorSelect = (targetCategory: string) => {
    setCategory(targetCategory);
    const el = document.getElementById('org-directory');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const content = (
    <div className="space-y-10">
      <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-1">
            {embedded ? 'Step 2 of 7 · Find Organisation' : 'Region-Based Discovery'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {embedded ? 'Find & Select an Organisation' : 'Discover Approved Organisations'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
            {embedded
              ? 'Choose a verified hospital, clinic, bank, civic office, or service centre below to proceed to Step 3 (Select Service).'
              : 'Filter verified hospitals, clinics, banks, civic offices, and service centres by Country, State/UT, District, City, and Locality.'}
          </p>
        </div>
        {embedded ? (
          <Link
            to="/customer/book?stage=service"
            className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap"
          >
            Continue to Step 3: Select Service <ArrowRight className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
          </Link>
        ) : (
          <Link
            to="/register-organisation"
            className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
          >
            Register Your Organisation <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        )}
      </ScrollReveal>

      {/* Supported Service Categories (Moved from Homepage — interactive filters on standalone Organisations page) */}
      {!embedded && (
        <section aria-labelledby="sectors-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-mono font-semibold text-cyan-300 tracking-wide mb-1">
                Multi-Sector Architecture
              </p>
              <h2 id="sectors-heading" className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Designed for Every Service Environment
              </h2>
              <p className="mt-1 text-sm text-slate-300 max-w-2xl">
                Select any sector below to filter approved branches across India instantly.
              </p>
            </div>
            {category !== 'All' && (
              <button
                type="button"
                onClick={() => setCategory('All')}
                className="ql-btn-secondary px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
              >
                Show All Categories
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SUPPORTED_SECTORS.map((sec, idx) => {
              const isSelected = category === sec.category && sec.category !== 'All';
              return (
                <button
                  key={sec.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSectorSelect(sec.category)}
                  className="group block text-left rounded-2xl w-full"
                >
                  <HolographicCard3D
                    interactive
                    delay={idx * 0.025}
                    className={`p-5 h-full ${
                      isSelected ? 'border-cyan-400/70 shadow-[0_0_24px_-8px_rgba(0,217,255,0.45)]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-400/25 flex items-center justify-center shrink-0">
                        {sec.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            className={`font-display font-bold text-sm transition-colors ${
                              isSelected ? 'text-cyan-300' : 'text-white group-hover:text-cyan-300'
                            }`}
                          >
                            {sec.name}
                          </h3>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-cyan-300/60 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">{sec.desc}</p>
                      </div>
                    </div>
                  </HolographicCard3D>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Cascading Region + Search Controls */}
      <div id="org-directory" className="scroll-mt-20 space-y-8">
        <div className="ql-glass rounded-2xl p-5 sm:p-6 space-y-5">
          <RegionSelector
            value={region}
            onChange={setRegion}
            showGpsButton
            gpsActive={Boolean(coords)}
            onGpsLocated={(c) => {
              setCoords(c);
              setSort('distance_asc');
            }}
          />

          <div className="pt-4 border-t border-blue-400/15 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-cyan-300/75 absolute left-3 top-3" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by organisation name, service, city, or locality..."
                className="w-full pl-9 pr-3 py-2.5 text-sm ql-input rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                aria-label="Sort organisations"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full px-3 py-2.5 text-sm ql-input rounded-lg"
              >
                <option value="wait_asc">Sort: Shortest Wait Time</option>
                <option value="distance_asc">Sort: Nearest Distance</option>
                <option value="name_asc">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Smart Branch Recommendations — Frosted Pearl White Highlight Cards */}
        {!loading && recommendations.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-300" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#F2F6FF]">Smart Branch Recommendations</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommendations.map((rec, idx) => (
                <HolographicCard3D
                  key={rec.branch.id}
                  variant="pearl"
                  delay={idx * 0.04}
                  className="p-4 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#1D4ED8]">
                      {rec.organisationCategory} · {rec.branch.city}
                    </p>
                    <h3 className="font-display font-bold text-sm text-[#0B1225] mt-1">
                      {rec.organisationName} — {rec.branch.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">{rec.recommendationReason}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className={rec.openStatus.open ? 'text-emerald-700 font-semibold' : 'text-slate-600'}>
                      {rec.openStatus.label}
                    </span>
                    <Link
                      to={`/customer/book?${rec.organisationId ? `orgId=${rec.organisationId}&` : ''}branchId=${rec.branch.id}&stage=service`}
                      className="ql-btn-secondary-pearl inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      {embedded ? 'Select Service →' : 'Book Here →'}
                    </Link>
                  </div>
                </HolographicCard3D>
              ))}
            </div>
          </section>
        )}

        {/* Organisation Cards */}
        {error && (
          <div className="p-4 rounded-xl border border-rose-400/35 bg-rose-500/15 text-sm text-rose-200">{error}</div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-[#0B1225] border border-blue-400/15 ql-skeleton" />
            ))}
          </div>
        ) : organisations.length === 0 ? (
          <div className="ql-glass rounded-2xl p-10 text-center">
            <Building2 className="w-10 h-10 text-cyan-300/70 mx-auto mb-3" aria-hidden="true" />
            <h3 className="font-display font-bold text-lg text-white">No Approved Branches Match This Region</h3>
            <p className="text-sm text-slate-300 mt-1 max-w-md mx-auto">
              Try clearing the locality or city filter, or register your organisation so customers in this area can book tokens.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRegion({ country: 'India', state: '', district: '', city: '', locality: '' });
                  setCategory('All');
                  setQuery('');
                }}
                className="ql-btn-secondary px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Show All Approved Locations
              </button>
              <Link
                to="/register-organisation"
                className="ql-neon-btn px-4 py-2 rounded-lg text-sm font-semibold"
              >
                Register Organisation
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {organisations.map((org, orgIdx) => (
              <motion.article
                key={org.id}
                initial={{ opacity: 0, y: 28, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.48, delay: (orgIdx % 2) * 0.08, ease: MOTION_EASE }}
                className="ql-glass ql-hover-lift rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="h-44 bg-[#0B1225] relative overflow-hidden">
                    <motion.img
                      src={org.imageUrl}
                      alt={`${org.name} reception`}
                      referrerPolicy="no-referrer"
                      initial={{ opacity: 0, scale: 1.07 }}
                      whileInView={{ opacity: 0.92, scale: 1 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{ duration: 0.65, ease: MOTION_EASE }}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070B18] via-transparent to-transparent" />
                  </div>
                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-semibold text-cyan-300">{org.category}</span>
                      <span>·</span>
                      <span>{org.branches.length} matching branch{org.branches.length > 1 ? 'es' : ''}</span>
                      <span>·</span>
                      <span>{org.serviceCount} service{org.serviceCount !== 1 ? 's' : ''}</span>
                      {org.avgRating !== null && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" aria-hidden="true" />
                            {org.avgRating} ({org.reviewCount})
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-xl font-bold text-white mt-2">{org.name}</h2>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{org.description}</p>

                    {/* Branch Breakdown */}
                    <div className="mt-5 divide-y divide-blue-400/15 border-t border-blue-400/15">
                      {org.branches.map((br) => (
                        <div key={br.id} className="py-3.5 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-white">{br.name}</p>
                              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 shrink-0 text-cyan-300/75" aria-hidden="true" />
                                {br.locality}, {br.city}, {br.district}, {br.state}
                                {br.distanceKm !== null ? ` (${br.distanceKm} km)` : ''}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-medium ${
                                br.openStatus.open ? 'text-emerald-300' : 'text-slate-400'
                              }`}
                            >
                              {br.openStatus.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-cyan-300/75" aria-hidden="true" />
                              {br.crowd.waitingCount} waiting
                              {br.crowd.estimatedWaitMinutes !== null
                                ? ` · ~${br.crowd.estimatedWaitMinutes} min`
                                : ''}
                            </span>
                            <span>Crowd: {br.crowd.label}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <Link
                              to={`/customer/book?orgId=${org.id}&branchId=${br.id}&stage=service`}
                              className="ql-neon-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              {embedded ? 'Select Service →' : 'Book Token'}
                            </Link>
                            <Link
                              to={`/live-board/${br.id}`}
                              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              <Radio className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                              Live Board
                            </Link>
                            <Link
                              to={`/kiosk/${br.id}`}
                              className="ql-btn-tertiary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                            >
                              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                              Kiosk Mode
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>

      {/* For Organisations and Staff Section (moved from Homepage — standalone Organisations page) */}
      {!embedded && (
        <ScrollReveal className="pt-4">
          <HolographicCard3D className="p-8 border-violet-400/25">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/35 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-violet-300" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-mono font-semibold text-cyan-300">For Organisations &amp; Staff</p>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Run Unified Digital &amp; Walk-In Queues Across Every Branch
                    </h2>
                  </div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Unify online bookings, self-service kiosk walk-ins, counter staff workflows, and lobby TV displays under one verified organisation portal.
                </p>
                <ul className="space-y-2.5 text-sm text-slate-200">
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

              <div className="lg:col-span-5 flex flex-col gap-3">
                <Link
                  to="/register-organisation"
                  className="ql-neon-btn inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
                >
                  Register Your Organisation <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login?role=organisation"
                    className="ql-btn-secondary inline-flex items-center justify-center px-3.5 py-2.5 rounded-xl text-xs font-semibold"
                  >
                    Organisation Login
                  </Link>
                  <Link
                    to="/login?role=staff"
                    className="ql-btn-secondary inline-flex items-center justify-center px-3.5 py-2.5 rounded-xl text-xs font-semibold"
                  >
                    Staff Login
                  </Link>
                </div>
                <Link
                  to="/live-board"
                  className="ql-btn-tertiary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                >
                  <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                  Preview Live Reception Board
                </Link>
              </div>
            </div>
          </HolographicCard3D>
        </ScrollReveal>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-24">{content}</main>
      <Footer />
    </div>
  );
};
