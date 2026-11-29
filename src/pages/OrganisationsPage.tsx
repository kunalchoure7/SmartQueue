import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Clock,
  MapPin,
  Monitor,
  Radio,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { HolographicCard3D } from '../components/FuturisticVisuals.tsx';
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

  const content = (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider mb-1">
            Region-Based Discovery
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Discover Approved Organisations
          </h1>
          <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
            Filter verified hospitals, clinics, banks, civic offices, and service centres by Country, State/UT, District, City, and Locality.
          </p>
        </div>
        <Link
          to="/register-organisation"
          className="ql-btn-tertiary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap"
        >
          Register Your Organisation <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Cascading Region + Search Controls */}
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
            <Search className="w-4 h-4 text-cyan-300/75 absolute left-3 top-3" />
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
            <Sparkles className="w-4 h-4 text-cyan-300" />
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
                    to={`/customer/book?${rec.organisationId ? `orgId=${rec.organisationId}&` : ''}branchId=${rec.branch.id}`}
                    className="ql-btn-secondary-pearl inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    Book Here →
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
            <div key={n} className="h-64 rounded-2xl bg-[#0B1225] border border-blue-400/15" />
          ))}
        </div>
      ) : organisations.length === 0 ? (
        <div className="ql-glass rounded-2xl p-10 text-center">
          <Building2 className="w-10 h-10 text-cyan-300/70 mx-auto mb-3" />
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
          {organisations.map((org) => (
            <article
              key={org.id}
              className="ql-glass rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-44 bg-[#0B1225] relative overflow-hidden">
                  <img
                    src={org.imageUrl}
                    alt={`${org.name} reception`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-90"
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
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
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
                              <MapPin className="w-3.5 h-3.5 shrink-0 text-cyan-300/75" />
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
                            <Clock className="w-3.5 h-3.5 text-cyan-300/75" />
                            {br.crowd.waitingCount} waiting
                            {br.crowd.estimatedWaitMinutes !== null
                              ? ` · ~${br.crowd.estimatedWaitMinutes} min`
                              : ''}
                          </span>
                          <span>Crowd: {br.crowd.label}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <Link
                            to={`/customer/book?orgId=${org.id}&branchId=${br.id}`}
                            className="ql-neon-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                          >
                            Book Token
                          </Link>
                          <Link
                            to={`/live-board/${br.id}`}
                            className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                          >
                            <Radio className="w-3.5 h-3.5 text-cyan-300" />
                            Live Board
                          </Link>
                          <Link
                            to={`/kiosk/${br.id}`}
                            className="ql-btn-tertiary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                          >
                            <Monitor className="w-3.5 h-3.5" />
                            Kiosk Mode
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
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
