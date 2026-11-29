import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Clock,
  Compass,
  Mic,
  PlusCircle,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import { HolographicCard3D } from '../../components/FuturisticVisuals.tsx';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { CrowdPredictionResult, NotificationItem, QueueBooking } from '../../shared/types.ts';
import { CustomerLayout } from './CustomerLayout.tsx';

interface EnrichedBooking extends QueueBooking {
  hasFeedback?: boolean;
  qrDataUrl?: string;
}

interface BranchRec {
  branch: {
    id: string;
    organisationId: string;
    name: string;
    city: string;
    locality: string;
  };
  organisationName: string;
  organisationCategory: string;
  crowd: CrowdPredictionResult;
  distanceKm: number | null;
  recommendationReason: string;
}

export const CustomerDashboardPage: React.FC = () => {
  const { user } = useApp();
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [familyCount, setFamilyCount] = useState(0);
  const [recommendations, setRecommendations] = useState<BranchRec[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ bookings: EnrichedBooking[] }>('/api/bookings/my'),
      apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
      apiFetch<{ members: unknown[] }>('/api/family'),
      apiFetch<{ recommendations: BranchRec[] }>('/api/recommendations'),
    ])
      .then(([b, n, f, r]) => {
        setBookings(b.bookings || []);
        setNotifications(n.notifications || []);
        setFamilyCount(f.members?.length || 0);
        setRecommendations((r.recommendations || []).slice(0, 3));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeTokens = bookings.filter((b) => ['waiting', 'checked_in', 'serving'].includes(b.status));
  const completedTokens = bookings.filter((b) => b.status === 'completed');
  const unreadNotifs = notifications.filter((n) => !n.read);

  return (
    <CustomerLayout>
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Customer Dashboard
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Track active queue tokens in real time, prepare required documents, or book a new slot.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/customer/book?voice=1"
              className="ql-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
            >
              <Mic className="w-4 h-4 text-cyan-300" />
              Voice Booking
            </Link>
            <Link
              to="/customer/book"
              className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              Book Digital Token
            </Link>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <HolographicCard3D variant="pearl" className="p-5">
            <div className="flex items-center justify-between text-slate-700">
              <span className="text-xs font-semibold">Active Tokens</span>
              <Ticket className="w-4 h-4 text-[#246BFD]" />
            </div>
            <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-[#0B1225]">
              {activeTokens.length}
            </p>
            <Link to="/customer/tokens" className="ql-btn-tertiary-pearl mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold">
              View live queue →
            </Link>
          </HolographicCard3D>

          <HolographicCard3D delay={0.04} className="p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Completed Visits</span>
              <Clock className="w-4 h-4 text-blue-300" />
            </div>
            <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-white">
              {completedTokens.length}
            </p>
            <Link to="/customer/history" className="ql-btn-tertiary mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold">
              History &amp; receipts →
            </Link>
          </HolographicCard3D>

          <HolographicCard3D delay={0.08} className="p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Unread Alerts</span>
              <Bell className="w-4 h-4 text-violet-300" />
            </div>
            <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-white">
              {unreadNotifs.length}
            </p>
            <Link
              to="/customer/notifications"
              className="ql-btn-tertiary mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold"
            >
              Open notifications →
            </Link>
          </HolographicCard3D>

          <HolographicCard3D delay={0.12} className="p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium">Family Profiles</span>
              <Users className="w-4 h-4 text-cyan-300" />
            </div>
            <p className="mt-2 text-2xl font-display font-bold font-mono tabular-nums text-white">
              {familyCount}
            </p>
            <Link to="/customer/family" className="ql-btn-tertiary mt-2 inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded-md text-xs font-semibold">
              Manage family →
            </Link>
          </HolographicCard3D>
        </div>

        {/* Active Tokens Section */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 ql-glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-display font-bold text-white">Active Queue Tokens</h2>
              <Link to="/customer/tokens" className="ql-btn-tertiary px-2 py-1 rounded-md text-xs font-semibold">
                View all
              </Link>
            </div>

            {loading ? (
              <p className="text-sm text-slate-400 py-6">Loading your active tokens...</p>
            ) : activeTokens.length === 0 ? (
              <div className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-6 text-center">
                <p className="text-sm font-semibold text-white">No active tokens right now</p>
                <p className="mt-1 text-xs text-slate-300">
                  Choose an approved hospital, bank, clinic, or civic office in your region to generate a digital token.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                  <Link
                    to="/customer/book"
                    className="ql-neon-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    Book a Token
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/customer/discover"
                    className="ql-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
                  >
                    <Compass className="w-3.5 h-3.5 text-cyan-300" />
                    Explore Region Directory
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {activeTokens.map((tok) => (
                  <div
                    key={tok.id}
                    className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-display font-bold font-mono tabular-nums text-cyan-300">
                          {tok.tokenNumber}
                        </span>
                        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
                          · {tok.status.replace('_', ' ')}
                        </span>
                        {tok.isSeniorPriority && (
                          <span className="text-xs font-semibold text-amber-300">· Senior Priority</span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-white mt-0.5 truncate">
                        {tok.organisationName} — {tok.branchName}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {tok.serviceName} · {tok.counterName} · Pos{' '}
                        <span className="font-mono font-semibold tabular-nums text-cyan-200">#{tok.queuePosition}</span> · Est.{' '}
                        <span className="font-mono font-semibold tabular-nums text-white">{tok.estimatedWaitMinutes}m</span>
                      </p>
                    </div>
                    <Link
                      to={`/customer/track/${tok.id}`}
                      className="ql-neon-btn inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Track Live
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Smart Recommendations & Recent Alerts */}
          <div className="space-y-6">
            <div className="ql-pearl-glass rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-[#246BFD]" />
                <h2 className="text-sm font-display font-bold text-[#0B1225]">Faster Branch Suggestions</h2>
              </div>
              {recommendations.length === 0 ? (
                <p className="text-xs text-slate-600">No active branches available for comparison right now.</p>
              ) : (
                <div className="space-y-3">
                  {recommendations.map((rec) => (
                    <div key={rec.branch.id} className="pb-3 border-b border-[#0B1225]/12 last:border-0 last:pb-0">
                      <p className="text-xs font-bold text-[#0B1225]">{rec.organisationName}</p>
                      <p className="text-xs text-slate-700">
                        {rec.branch.name} · {rec.branch.city}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
                        <span>
                          {rec.crowd.label} ·{' '}
                          <span className="font-mono font-semibold tabular-nums text-[#0B1225]">
                            {rec.crowd.waitingCount} waiting
                          </span>
                        </span>
                        <Link
                          to={`/customer/book?orgId=${rec.branch.organisationId}&branchId=${rec.branch.id}`}
                          className="ql-btn-secondary-pearl px-2.5 py-1 rounded-md text-[11px] font-semibold"
                        >
                          Book →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="ql-glass rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-display font-bold text-white">Recent Notifications</h2>
                <Link to="/customer/notifications" className="ql-btn-tertiary px-2 py-1 rounded-md text-xs font-semibold">
                  All
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400">No alerts yet. Queue updates will appear here automatically.</p>
              ) : (
                <div className="space-y-3">
                  {notifications.slice(0, 4).map((n) => (
                    <div key={n.id} className="pb-2.5 border-b border-blue-400/15 last:border-0 last:pb-0">
                      <p className="text-xs font-semibold text-white">{n.title}</p>
                      <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
};
