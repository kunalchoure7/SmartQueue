import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ConfirmDialog } from '../../components/ConfirmDialog.tsx';
import { MOTION_EASE, QrRevealCard } from '../../components/MotionPrimitives.tsx';
import { EmptyState, SkeletonCard, SkeletonTable } from '../../components/UiPolish.tsx';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { FeedbackRecord, FamilyMember, NotificationItem, QueueBooking } from '../../shared/types.ts';
import { CustomerLayout } from './CustomerLayout.tsx';

interface EnrichedBooking extends QueueBooking {
  hasFeedback?: boolean;
  qrDataUrl?: string;
}

// =========================================================================
// 1. ACTIVE TOKENS (/customer/tokens)
// =========================================================================
export const ActiveTokensPage: React.FC = () => {
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    void apiFetch<{ bookings: EnrichedBooking[] }>('/api/bookings/my')
      .then((res) => setBookings((res.bookings || []).filter((b) => ['waiting', 'checked_in', 'serving'].includes(b.status))))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <CustomerLayout activeStep={5}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Step 5 of 7 · Generated Tokens &amp; QR Codes
            </p>
            <h1 className="text-2xl font-display font-bold text-white mt-0.5">Active Queue Tokens</h1>
            <p className="text-sm text-slate-300 mt-1">Your generated digital tokens and signed QR codes ready for reception check-in or Step 6 live tracking.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-300" />
              Refresh
            </button>
            <Link
              to="/customer/book"
              className="ql-neon-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold"
            >
              Book New Token
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-5">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={<Ticket className="w-6 h-6" />}
            title="No active queue tokens"
            description="Book a digital token to avoid physical waiting rooms and receive real-time counter notifications."
            actionLabel="Book Digital Token"
            actionTo="/customer/book"
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {bookings.map((b, idx) => (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.44, delay: idx * 0.08, ease: MOTION_EASE }}
                className="ql-glass ql-hover-lift rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-2xl font-display font-extrabold font-mono tabular-nums text-cyan-300">
                      {b.tokenNumber}
                    </p>
                    <p className="text-sm font-bold text-white mt-1">{b.organisationName}</p>
                    <p className="text-xs text-slate-300">
                      {b.branchName} · {b.serviceName}
                    </p>
                    <p className="text-xs text-slate-400 mt-2">
                      Position <strong className="font-mono tabular-nums text-cyan-200">#{b.queuePosition}</strong> ·
                      Est. <strong className="font-mono tabular-nums text-white">{b.estimatedWaitMinutes}m</strong>{' '}
                      · {b.counterName}
                    </p>
                  </div>
                  {b.qrDataUrl && (
                    <QrRevealCard className="p-1.5 rounded-lg bg-white shrink-0">
                      <img
                        src={b.qrDataUrl}
                        alt={`QR for ${b.tokenNumber}`}
                        className="w-18 h-18"
                      />
                    </QrRevealCard>
                  )}
                </div>

                <div className="pt-3 border-t border-blue-400/15 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium capitalize text-slate-300">
                    {b.status.replace('_', ' ')} · {b.bookingDate}
                  </span>
                  <Link
                    to={`/customer/track/${b.id}`}
                    className="ql-neon-btn inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold"
                  >
                    Live Tracker
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};

// =========================================================================
// 2. BOOKING HISTORY & DIGITAL RECEIPTS (/customer/history)
// =========================================================================
export const BookingHistoryPage: React.FC = () => {
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled' | 'missed'>('all');

  useEffect(() => {
    void apiFetch<{ bookings: EnrichedBooking[] }>('/api/bookings/my')
      .then((res) => setBookings(res.bookings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = bookings.filter((b) => (filter === 'all' ? true : b.status === filter));

  const downloadReceipt = (b: EnrichedBooking) => {
    const content = [
      'SMARTQUEUE DIGITAL VISIT RECEIPT (TEAM INNOV8)',
      '=============================================',
      `Token Number   : ${b.tokenNumber}`,
      `Booking Code   : ${b.bookingCode}`,
      `Organisation   : ${b.organisationName}`,
      `Branch         : ${b.branchName}`,
      `Service        : ${b.serviceName}`,
      `Counter        : ${b.counterName}`,
      `Beneficiary    : ${b.beneficiaryName} (${b.beneficiaryRelation})`,
      `Date & Slot    : ${b.bookingDate} (${b.timeSlot})`,
      `Senior Priority: ${b.isSeniorPriority ? 'Yes' : 'No'}`,
      `Status         : ${b.status}`,
      `Created At     : ${b.createdAt}`,
      b.completedAt ? `Completed At   : ${b.completedAt}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartqueue-receipt-${b.bookingCode}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-display font-bold text-white">Booking History &amp; Digital Receipts</h1>
            <p className="text-sm text-slate-300 mt-1">Review past visits, download receipts, or rebook quickly.</p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'completed', 'cancelled', 'missed'] as const).map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-all active:scale-[0.97] ${
                    active
                      ? 'bg-gradient-to-r from-[#246BFD] to-[#1D4ED8] text-white border-cyan-400/60 shadow-[0_4px_12px_rgba(36,107,253,0.3)]'
                      : 'bg-[#0B1225] text-slate-200 border-[#F2F6FF]/20 hover:border-cyan-400/50 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Ticket className="w-6 h-6" />}
            title="No bookings match this filter"
            description="Switch filters above or book your next visit to see digital receipts and visit history."
            actionLabel="Book a Token"
            actionTo="/customer/book"
          />
        ) : (
          <div className="ql-glass rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1225]/90 border-b border-blue-400/20 text-cyan-300/80 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-semibold">Token</th>
                  <th className="px-4 py-3 font-semibold">Organisation &amp; Branch</th>
                  <th className="px-4 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Date &amp; Slot</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-400/15">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-blue-500/10 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-cyan-300 whitespace-nowrap">{b.tokenNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{b.organisationName}</p>
                      <p className="text-slate-400">{b.branchName}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{b.serviceName}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-300">
                      {b.bookingDate} · {b.timeSlot}
                    </td>
                    <td className="px-4 py-3 capitalize font-semibold text-slate-200">{b.status.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => downloadReceipt(b)}
                        className="ql-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                      <Link
                        to={`/customer/book?orgId=${b.organisationId}&branchId=${b.branchId}`}
                        className="ql-neon-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold"
                      >
                        Rebook
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};

// =========================================================================
// 3. NOTIFICATIONS & PREFERENCES (/customer/notifications)
// =========================================================================
export const NotificationsPage: React.FC = () => {
  const { user, refreshUser, browserNotifPermission, requestBrowserNotifications, pushToast, refreshUnreadCount } = useApp();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const load = useCallback(() => {
    void apiFetch<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((res) => setItems(res.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    load();
    void refreshUnreadCount();
    pushToast({ variant: 'success', title: 'All notifications marked read' });
  };

  const togglePref = async (key: keyof NonNullable<typeof user>['notificationPrefs']) => {
    if (!user) return;
    setSavingPrefs(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: { notificationPrefs: { ...user.notificationPrefs, [key]: !user.notificationPrefs[key] } },
      });
      await refreshUser();
    } finally {
      setSavingPrefs(false);
    }
  };

  const sendTestAlert = () => {
    pushToast({
      variant: 'alert',
      title: 'SmartQueue Live Alert Test',
      message: 'In-app real-time notifications are working cleanly.',
    });
    if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
      try {
        new window.Notification('SmartQueue Alert Test', {
          body: 'Browser queue notifications are active for your turns and counter assignments.',
        });
      } catch {
        // ignore in restricted environments
      }
    }
  };

  return (
    <CustomerLayout activeStep={7}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Step 7 of 7 · Turn Alerts &amp; Notifications
            </p>
            <h1 className="text-2xl font-display font-bold text-white mt-0.5">Notifications &amp; Alert Preferences</h1>
            <p className="text-sm text-slate-300 mt-1">
              Automatic alerts fire for token generated, only 3 customers ahead, turn approaching, counter assigned, queue
              delays, reschedules, and cancellations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={sendTestAlert}
              className="ql-btn-secondary px-3.5 py-2 rounded-lg text-xs font-semibold"
            >
              Test Alert
            </button>
            {items.some((i) => !i.read) && (
              <button
                type="button"
                onClick={markAllRead}
                className="ql-btn-secondary px-4 py-2 rounded-lg text-xs font-semibold"
              >
                Mark All Read
              </button>
            )}
          </div>
        </div>

        {/* Browser Notification Permission Banner */}
        <div className="ql-pearl-glass-soft rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border border-cyan-400/30">
          <div className="text-xs sm:text-sm text-slate-200">
            <strong className="text-white block">Browser Push Notifications</strong>
            {browserNotifPermission === 'granted'
              ? 'Enabled — your browser will show live alerts even when switching tabs.'
              : browserNotifPermission === 'denied'
                ? 'Blocked in browser site settings. In-app real-time notifications remain active.'
                : browserNotifPermission === 'unsupported'
                  ? 'Not supported on this browser. In-app real-time notifications are active.'
                  : 'Allow browser alerts so you never miss your turn when 3 customers remain ahead.'}
          </div>
          {browserNotifPermission === 'default' && (
            <button
              type="button"
              onClick={() => void requestBrowserNotifications()}
              className="ql-neon-btn px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap"
            >
              Enable Browser Notifications
            </button>
          )}
        </div>

        {/* Channel Toggles */}
        {user && (
          <div className="ql-glass rounded-2xl p-5">
            <h2 className="text-sm font-display font-bold text-white mb-3">Channel Preferences</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              {(
                [
                  ['inApp', 'In-App Alerts'],
                  ['browser', 'Browser Alerts'],
                  ['push', 'Push (FCM)'],
                  ['email', 'Email (SMTP)'],
                  ['sms', 'SMS Gateway'],
                ] as const
              ).map(([key, label]) => {
                const enabled = Boolean(user.notificationPrefs[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    disabled={savingPrefs}
                    onClick={() => void togglePref(key)}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-all active:scale-[0.98] ${
                      enabled
                        ? 'border-cyan-400/55 bg-[#246BFD]/18 text-white'
                        : 'border-[#F2F6FF]/18 bg-[#0B1225]/90 text-slate-300 hover:border-cyan-400/45 hover:text-white'
                    }`}
                  >
                    <span className="font-semibold">{label}</span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                          enabled ? 'bg-[#246BFD]' : 'bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-[14px]' : 'translate-x-[2px]'
                          }`}
                        />
                      </span>
                      <span className="text-[11px] font-mono font-bold text-cyan-300 w-5">{enabled ? 'On' : 'Off'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Alert Feed */}
        <div className="ql-glass rounded-2xl divide-y divide-blue-400/15 overflow-hidden">
          {loading ? (
            <p className="p-6 text-sm text-slate-400">Loading notifications...</p>
          ) : items.length === 0 ? (
            <div className="p-10 text-center">
              <Bell className="w-7 h-7 text-cyan-300/70 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-white">No notifications yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Token confirmations, turn approaching alerts, and reschedules appear here.
              </p>
            </div>
          ) : (
            items.map((n, idx) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.035, 0.25), ease: MOTION_EASE }}
                className={`p-4 flex items-start justify-between gap-4 transition-colors ${n.read ? '' : 'bg-blue-500/10'}`}
              >
                <div>
                  <p className="text-sm font-semibold text-white">{n.title}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5 font-mono tabular-nums">
                    {new Date(n.createdAt).toLocaleString()} · In-App: {n.channels.inApp} · Email: {n.channels.email} ·
                    SMS: {n.channels.sms}
                  </p>
                </div>
                {n.tokenId && (
                  <Link
                    to={`/customer/track/${n.tokenId}`}
                    className="ql-btn-tertiary px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Open Token →
                  </Link>
                )}
              </motion.div>
            ))
          )}
        </div>
      </div>
    </CustomerLayout>
  );
};

// =========================================================================
// 4. FAMILY & CAREGIVER PROFILES (/customer/family)
// =========================================================================
export const FamilyProfilesPage: React.FC = () => {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState<FamilyMember['relationship']>('Parent');
  const [age, setAge] = useState(65);
  const [consentGranted, setConsentGranted] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<FamilyMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    void apiFetch<{ members: FamilyMember[] }>('/api/family')
      .then((res) => setMembers(res.members || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/family', {
        method: 'POST',
        body: { fullName, relationship, age: Number(age), isSenior: Number(age) >= 60, consentGranted, notes },
      });
      setFullName('');
      setNotes('');
      setConsentGranted(false);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save family profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/family/${encodeURIComponent(memberToDelete.id)}`, { method: 'DELETE' });
      setMemberToDelete(null);
      load();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Family &amp; Caregiver Booking Profiles</h1>
          <p className="text-sm text-slate-300 mt-1">
            Add parents, senior family members, or dependants so you can book and track digital tokens on their behalf.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleAdd} className="ql-glass rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-display font-bold text-white">Add Family Member</h2>
            {error && (
              <p className="text-xs text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg p-2.5">{error}</p>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Family member's full name"
                className="w-full px-3 py-2 text-sm rounded-lg ql-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Relationship</label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as FamilyMember['relationship'])}
                  className="w-full px-3 py-2 text-sm rounded-lg ql-input"
                >
                  <option value="Parent">Parent</option>
                  <option value="Senior Family Member">Senior Family Member</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Child">Child</option>
                  <option value="Dependant">Dependant</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Age</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg ql-input font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Assistance Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Wheelchair access helpful"
                className="w-full px-3 py-2 text-sm rounded-lg ql-input"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="mt-0.5 rounded border-blue-400/40 bg-[#070B18] text-[#246BFD]"
              />
              <span>I confirm I have consent to book and manage queue tokens for this family member.</span>
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="ql-neon-btn w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {submitting ? 'Saving...' : 'Save Family Profile'}
            </button>
          </form>

          <div className="lg:col-span-2 ql-glass rounded-2xl p-5">
            <h2 className="text-sm font-display font-bold text-white mb-4">Saved Profiles ({members.length})</h2>
            {members.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                <Users className="w-7 h-7 text-cyan-300/60 mx-auto mb-2" />
                No family profiles saved yet.
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">
                        {m.fullName}{' '}
                        <span className="text-xs font-medium text-slate-400">
                          · {m.relationship} · Age {m.age}
                        </span>
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {m.isSenior ? 'Eligible for Senior Priority Queue' : 'Standard Queue'}
                        {m.notes ? ` · ${m.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to="/customer/book"
                        className="ql-neon-btn px-3 py-1.5 rounded-lg text-xs font-semibold"
                      >
                        Book Token
                      </Link>
                      <button
                        type="button"
                        onClick={() => setMemberToDelete(m)}
                        aria-label={`Remove ${m.fullName}`}
                        title={`Remove ${m.fullName}`}
                        className="ql-btn-danger p-2 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(memberToDelete)}
        title="Remove Family Profile?"
        description={
          memberToDelete
            ? `Remove ${memberToDelete.fullName} (${memberToDelete.relationship}) from your saved caregiver profiles? Existing token history will remain intact.`
            : ''
        }
        confirmLabel="Remove Profile"
        cancelLabel="Keep Profile"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setMemberToDelete(null)}
      />
    </CustomerLayout>
  );
};

// =========================================================================
// 5. FEEDBACK & RATINGS (/customer/feedback)
// =========================================================================
export const CustomerFeedbackPage: React.FC = () => {
  const [eligible, setEligible] = useState<EnrichedBooking[]>([]);
  const [submitted, setSubmitted] = useState<FeedbackRecord[]>([]);
  const [bookingId, setBookingId] = useState('');
  const [rating, setRating] = useState(5);
  const [serviceExperience, setServiceExperience] = useState(5);
  const [waitTimeExperience, setWaitTimeExperience] = useState(5);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    Promise.all([
      apiFetch<{ bookings: EnrichedBooking[] }>('/api/bookings/my'),
      apiFetch<{ feedback: FeedbackRecord[] }>('/api/feedback/my'),
    ])
      .then(([b, f]) => {
        const comp = (b.bookings || []).filter((x) => x.status === 'completed' && !x.hasFeedback);
        setEligible(comp);
        if (comp[0]) setBookingId(comp[0].id);
        setSubmitted(f.feedback || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await apiFetch('/api/feedback', {
        method: 'POST',
        body: { bookingId, rating, serviceExperience, waitTimeExperience, comment },
      });
      setMessage('Thank you! Your verified visit rating has been recorded.');
      setComment('');
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Visit Feedback &amp; Ratings</h1>
          <p className="text-sm text-slate-300 mt-1">
            Verified ratings can be submitted once per completed service visit.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="ql-glass rounded-2xl p-6">
            <h2 className="text-sm font-display font-bold text-white mb-4">Submit Feedback</h2>
            {message && (
              <p className="mb-3 text-xs text-cyan-200 bg-cyan-500/15 border border-cyan-400/35 rounded-lg p-3">{message}</p>
            )}
            {error && (
              <p className="mb-3 text-xs text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg p-3">{error}</p>
            )}

            {eligible.length === 0 ? (
              <p className="text-xs text-slate-300">
                You have no completed visits awaiting feedback. Once staff mark your token completed, it will appear
                here automatically.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Completed Visit</label>
                  <select
                    value={bookingId}
                    onChange={(e) => setBookingId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg ql-input"
                  >
                    {eligible.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.tokenNumber} — {b.organisationName} ({b.serviceName})
                      </option>
                    ))}
                  </select>
                </div>

                {(
                  [
                    ['Overall Rating', rating, setRating],
                    ['Counter & Service Quality', serviceExperience, setServiceExperience],
                    ['Wait-Time Accuracy', waitTimeExperience, setWaitTimeExperience],
                  ] as const
                ).map(([label, val, setter]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">{label}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setter(n)}
                          aria-label={`${label}: ${n} stars`}
                          aria-pressed={val === n}
                          title={`Rate ${n} out of 5`}
                          className="p-1 rounded-md hover:bg-amber-400/15 hover:scale-110 active:scale-95 transition-all"
                        >
                          <Star
                            className={`w-5 h-5 ${n <= val ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Comments (Optional)</label>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share what worked well or what can be improved..."
                    className="w-full px-3 py-2 text-sm rounded-lg ql-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="ql-neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {submitting ? 'Submitting...' : 'Submit Verified Feedback'}
                </button>
              </form>
            )}
          </div>

          <div className="ql-glass rounded-2xl p-6">
            <h2 className="text-sm font-display font-bold text-white mb-4">
              Your Submitted Reviews ({submitted.length})
            </h2>
            {submitted.length === 0 ? (
              <p className="text-xs text-slate-400">No reviews submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {submitted.map((f) => (
                  <div key={f.id} className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{f.organisationName}</span>
                      <span className="font-mono font-bold text-amber-300">{f.rating}/5 ★</span>
                    </div>
                    <p className="text-slate-400 mt-0.5">
                      {f.branchName} · {f.serviceName}
                    </p>
                    {f.comment && <p className="mt-2 text-slate-300">{f.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
};

// =========================================================================
// 6. PROFILE & EMAIL VERIFICATION (/customer/profile)
// =========================================================================
export const CustomerProfilePage: React.FC = () => {
  const { user, refreshUser, accessibility, updateAccessibility } = useApp();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isSeniorCitizen, setIsSeniorCitizen] = useState(Boolean(user?.isSeniorCitizen));
  const [verifyCode, setVerifyCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setSaving(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: { fullName, phone, isSeniorCitizen },
      });
      await refreshUser();
      setStatusMsg('Profile settings saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setSaving(true);
    try {
      await apiFetch('/api/auth/verify-email', { method: 'POST', body: { code: verifyCode } });
      await refreshUser();
      setVerifyCode('');
      setStatusMsg('Email address verified successfully.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Profile &amp; Accessibility Preferences</h1>
          <p className="text-sm text-slate-300 mt-1">Keep your contact details and accessibility modes up to date.</p>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-4 py-3 text-xs text-cyan-200">
            <CheckCircle2 className="w-4 h-4" />
            {statusMsg}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">{error}</div>
        )}

        <form onSubmit={handleSave} className="ql-glass rounded-2xl p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg ql-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg ql-input"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isSeniorCitizen}
              onChange={(e) => setIsSeniorCitizen(e.target.checked)}
              className="rounded border-blue-400/40 bg-[#070B18] text-[#246BFD]"
            />
            <span>Senior Citizen Account (60+) — pre-select priority queue on eligible services</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={accessibility.easyAccessMode}
              onChange={(e) => updateAccessibility({ easyAccessMode: e.target.checked })}
              className="rounded border-blue-400/40 bg-[#070B18] text-[#246BFD]"
            />
            <span>Easy Access Mode (larger touch controls and simplified spacing)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="ql-neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Email Verification Box */}
        <div className="ql-glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white">Email Verification</p>
              <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                user?.emailVerified ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {user?.emailVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>

          {!user?.emailVerified && (
            <form onSubmit={handleVerifyEmail} className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                required
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Enter 6-digit verification code"
                className="px-3 py-2 text-xs font-mono rounded-lg ql-input"
              />
              <button
                type="submit"
                disabled={saving}
                className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Verify Email
              </button>
            </form>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
};
