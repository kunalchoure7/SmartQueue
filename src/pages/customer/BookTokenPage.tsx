import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Accessibility,
  AlertCircle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Mic,
  MicOff,
  Radio,
  Sparkles,
  Ticket,
  Users,
  Zap,
} from 'lucide-react';
import { LiveHeatmapPanel } from '../../components/LiveHeatmapPanel.tsx';
import { QrRevealCard } from '../../components/MotionPrimitives.tsx';
import { RegionSelector, type RegionSelection } from '../../components/RegionSelector.tsx';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import { syncBookingToFirestore } from '../../lib/firebase.ts';
import { getLanguageDef } from '../../shared/i18n.ts';
import type {
  BranchHeatmapData,
  BranchItem,
  CounterItem,
  CrowdPredictionResult,
  FamilyMember,
  OrganisationItem,
  QueueBooking,
  ServiceItem,
} from '../../shared/types.ts';
import { CustomerLayout } from './CustomerLayout.tsx';

interface DiscoveryBranch extends BranchItem {
  crowd: CrowdPredictionResult;
  openStatus: { open: boolean; label: string };
  services: ServiceItem[];
  counters: CounterItem[];
  distanceKm: number | null;
}

interface DiscoveryOrg extends OrganisationItem {
  branches: DiscoveryBranch[];
}

const TIME_SLOTS = [
  '09:00 – 10:00',
  '10:00 – 11:00',
  '11:00 – 12:00',
  '12:00 – 13:00',
  '14:00 – 15:00',
  '15:00 – 16:00',
  '16:00 – 17:00',
  '17:00 – 18:00',
];

function getNearestTodaySlot(): string {
  const hour = new Date().getHours();
  if (hour < 10) return TIME_SLOTS[0];
  if (hour < 11) return TIME_SLOTS[1];
  if (hour < 12) return TIME_SLOTS[2];
  if (hour < 13) return TIME_SLOTS[3];
  if (hour < 15) return TIME_SLOTS[4];
  if (hour < 16) return TIME_SLOTS[5];
  if (hour < 17) return TIME_SLOTS[6];
  return TIME_SLOTS[7];
}

export const BookTokenPage: React.FC = () => {
  const { user, categories, language } = useApp();
  const [searchParams] = useSearchParams();
  const preOrgId = searchParams.get('orgId') || '';
  const preBranchId = searchParams.get('branchId') || '';
  const stageParam = searchParams.get('stage') || '';
  const openVoiceInitially = searchParams.get('voice') === '1';

  const [region, setRegion] = useState<RegionSelection>({
    country: 'India',
    state: '',
    district: '',
    city: '',
    locality: '',
  });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [orgs, setOrgs] = useState<DiscoveryOrg[]>([]);
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(true);

  const [selectedOrgId, setSelectedOrgId] = useState(preOrgId);
  const [selectedBranchId, setSelectedBranchId] = useState(preBranchId);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedCounterId, setSelectedCounterId] = useState('');
  const [bookingMode, setBookingMode] = useState<'live_queue' | 'appointment'>('live_queue');
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState(() => getNearestTodaySlot());
  const [activeJourneyStep, setActiveJourneyStep] = useState<number>(() => (stageParam === 'join' ? 4 : 3));

  const [beneficiaryType, setBeneficiaryType] = useState<'self' | string>('self');
  const [isSeniorPriority, setIsSeniorPriority] = useState(Boolean(user?.isSeniorCitizen));
  const [preparedDocs, setPreparedDocs] = useState<string[]>([]);
  const [bookingSource, setBookingSource] = useState<'online' | 'voice'>('online');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{ booking: QueueBooking; qrDataUrl: string } | null>(null);

  const [voiceOpen, setVoiceOpen] = useState(openVoiceInitially);
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceParsing, setVoiceParsing] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  const [branchHeatmap, setBranchHeatmap] = useState<BranchHeatmapData | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(false);

  useEffect(() => {
    if (!selectedBranchId) {
      setBranchHeatmap(null);
      return;
    }
    void apiFetch<{ heatmap: BranchHeatmapData }>(`/api/branches/${encodeURIComponent(selectedBranchId)}/heatmap`)
      .then((res) => setBranchHeatmap(res.heatmap))
      .catch(() => setBranchHeatmap(null));
  }, [selectedBranchId]);

  useEffect(() => {
    void apiFetch<{ members: FamilyMember[] }>('/api/family')
      .then((res) => setFamily(res.members || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoadingOrgs(true);
    const qs = new URLSearchParams();
    if (region.country) qs.set('country', region.country);
    if (region.state) qs.set('state', region.state);
    if (region.district) qs.set('district', region.district);
    if (region.city) qs.set('city', region.city);
    if (region.locality) qs.set('locality', region.locality);
    if (selectedCategory && selectedCategory !== 'All') qs.set('category', selectedCategory);

    void apiFetch<{ organisations: DiscoveryOrg[] }>(`/api/organisations?${qs.toString()}`)
      .then((res) => {
        const list = res.organisations || [];
        setOrgs(list);
        const branchOwner = preBranchId
          ? list.find((o) => o.branches.some((b) => b.id === preBranchId))
          : undefined;
        if (preOrgId && list.some((o) => o.id === preOrgId)) {
          setSelectedOrgId(preOrgId);
        } else if (branchOwner) {
          setSelectedOrgId(branchOwner.id);
        } else if (list.length > 0 && !list.some((o) => o.id === selectedOrgId)) {
          setSelectedOrgId(list[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingOrgs(false));
  }, [region, selectedCategory, preOrgId, preBranchId]);

  const selectedOrg = useMemo(() => orgs.find((o) => o.id === selectedOrgId) || null, [orgs, selectedOrgId]);
  const branches = selectedOrg?.branches || [];

  useEffect(() => {
    if (!selectedOrg) {
      setSelectedBranchId('');
      return;
    }
    if (preBranchId && branches.some((b) => b.id === preBranchId)) {
      setSelectedBranchId(preBranchId);
    } else if (!branches.some((b) => b.id === selectedBranchId)) {
      setSelectedBranchId(branches[0]?.id || '');
    }
  }, [selectedOrg, branches, preBranchId, selectedBranchId]);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) || null,
    [branches, selectedBranchId]
  );

  const services = selectedBranch?.services || [];
  useEffect(() => {
    if (!services.some((s) => s.id === selectedServiceId)) {
      setSelectedServiceId(services[0]?.id || '');
      setPreparedDocs([]);
    }
  }, [services, selectedServiceId]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const compatibleCounters = useMemo(() => {
    if (!selectedBranch) return [];
    return selectedBranch.counters.filter(
      (c) => c.status !== 'closed' && (c.serviceIds.length === 0 || c.serviceIds.includes(selectedServiceId))
    );
  }, [selectedBranch, selectedServiceId]);

  const fasterAlternative = useMemo(() => {
    if (!selectedBranch || branches.length < 2) return null;
    const currentWait = selectedBranch.crowd.estimatedWaitMinutes ?? 999;
    const alt = branches
      .filter((b) => b.id !== selectedBranch.id && b.openStatus.open)
      .sort((a, b) => (a.crowd.estimatedWaitMinutes ?? 999) - (b.crowd.estimatedWaitMinutes ?? 999))[0];
    if (alt && (alt.crowd.estimatedWaitMinutes ?? 999) + 5 < currentWait) {
      return alt;
    }
    return null;
  }, [selectedBranch, branches]);

  const handleToggleDoc = (docName: string) => {
    setPreparedDocs((prev) => (prev.includes(docName) ? prev.filter((d) => d !== docName) : [...prev, docName]));
  };

  useEffect(() => {
    if (stageParam === 'join') {
      setActiveJourneyStep(4);
      if (selectedServiceId) {
        const el = document.getElementById('book-step-4');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (stageParam === 'service') {
      setActiveJourneyStep(3);
      if (preBranchId && selectedBranchId) {
        const el = document.getElementById('book-step-3');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [stageParam, preBranchId, selectedBranchId, selectedServiceId]);

  const handleSelectBookingMode = (mode: 'live_queue' | 'appointment') => {
    setBookingMode(mode);
    setActiveJourneyStep(4);
    if (mode === 'live_queue') {
      setBookingDate(new Date().toISOString().slice(0, 10));
      setTimeSlot(getNearestTodaySlot());
    }
  };

  const handleVoiceMic = () => {
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; start: () => void; onresult: ((e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; start: () => void; onresult: ((e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null } }).webkitSpeechRecognition;

    if (!Ctor) {
      setVoiceFeedback('Speech recognition is unavailable in this browser. Type your booking request below.');
      return;
    }
    const rec = new Ctor();
    rec.lang = getLanguageDef(language).speechLocale || 'en-IN';
    setVoiceListening(true);
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      setVoiceInput(text);
      setVoiceListening(false);
    };
    rec.onerror = () => setVoiceListening(false);
    rec.onend = () => setVoiceListening(false);
    rec.start();
  };

  const handleParseVoice = async () => {
    if (!voiceInput.trim()) return;
    setVoiceParsing(true);
    setVoiceFeedback('');
    try {
      const res = await apiFetch<{
        intent: {
          category?: string | null;
          city?: string | null;
          datePreference?: 'today' | 'tomorrow' | null;
          timeSlotPreference?: string | null;
          isSeniorPriority?: boolean;
          isSeniorCitizen?: boolean;
          assistantPrompt?: string;
          summary?: string;
        };
        matches: { organisation: OrganisationItem; branches: (BranchItem & { services: ServiceItem[] })[] }[];
      }>('/api/ai/voice-parse', {
        method: 'POST',
        body: { transcript: voiceInput.trim(), language },
      });

      setBookingSource('voice');
      if (res.intent.category) setSelectedCategory(res.intent.category);
      if (res.intent.isSeniorPriority || res.intent.isSeniorCitizen) setIsSeniorPriority(true);
      if (res.intent.datePreference === 'tomorrow') {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        setBookingDate(d.toISOString().slice(0, 10));
        setBookingMode('appointment');
      }
      if (res.intent.timeSlotPreference) {
        const slot = TIME_SLOTS.find((s) => s.toLowerCase().includes(res.intent.timeSlotPreference!.slice(0, 2)));
        if (slot) {
          setTimeSlot(slot);
          setBookingMode('appointment');
        }
      }

      const summaryText = res.intent.assistantPrompt || res.intent.summary || '';

      if (res.matches && res.matches.length > 0) {
        const first = res.matches[0];
        const firstBranch = first.branches[0];
        setRegion({
          country: firstBranch.country,
          state: firstBranch.state,
          district: firstBranch.district,
          city: firstBranch.city,
          locality: firstBranch.locality,
        });
        setSelectedOrgId(first.organisation.id);
        setSelectedBranchId(firstBranch.id);
        if (firstBranch.services?.[0]) setSelectedServiceId(firstBranch.services[0].id);
        setVoiceFeedback(
          `Matched "${first.organisation.name} — ${firstBranch.name}". ${summaryText} Please review all steps below and click Confirm Booking.`
        );
      } else {
        setVoiceFeedback(
          `${summaryText} No exact branch match was found for that city/category — please pick from the available approved organisations below.`
        );
      }
    } catch (err: unknown) {
      setVoiceFeedback(err instanceof Error ? err.message : 'Unable to parse voice request.');
    } finally {
      setVoiceParsing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg || !selectedBranch || !selectedService) {
      setError('Please select an approved organisation, branch, and service.');
      return;
    }
    setError('');
    setSubmitting(true);

    const famMember = beneficiaryType === 'self' ? null : family.find((f) => f.id === beneficiaryType) || null;

    try {
      const res = await apiFetch<{ booking: QueueBooking; qrDataUrl: string }>('/api/bookings', {
        method: 'POST',
        body: {
          organisationId: selectedOrg.id,
          branchId: selectedBranch.id,
          serviceId: selectedService.id,
          counterId: selectedCounterId || undefined,
          bookingDate,
          timeSlot,
          beneficiaryName: famMember ? famMember.fullName : user?.fullName,
          beneficiaryRelation: famMember ? famMember.relationship : 'Self',
          isSeniorPriority,
          preparedDocuments: preparedDocs,
          source: bookingSource,
        },
      });
      setConfirmed(res);
      void syncBookingToFirestore({
        id: res.booking.id,
        tokenNumber: res.booking.tokenNumber,
        organisationId: res.booking.organisationId,
        organisationName: res.booking.organisationName,
        branchId: res.booking.branchId,
        branchName: res.booking.branchName,
        serviceId: res.booking.serviceId,
        serviceName: res.booking.serviceName,
        beneficiaryName: res.booking.beneficiaryName,
        isSeniorPriority: res.booking.isSeniorPriority,
        bookingDate: res.booking.bookingDate,
        timeSlot: res.booking.timeSlot,
        status: res.booking.status,
      }).catch(() => {});
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to confirm booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    const b = confirmed.booking;
    return (
      <CustomerLayout activeStep={5}>
        <div className="max-w-2xl mx-auto ql-glass-strong rounded-3xl border-cyan-400/40 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono font-semibold uppercase tracking-widest">
            <CheckCircle2 className="w-4 h-4" />
            Step 5 of 7 · Digital Token &amp; QR Code Generated
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-display font-bold text-white">
            Token <span className="font-mono tabular-nums text-cyan-300">{b.tokenNumber}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {b.organisationName} — {b.branchName} · {b.serviceName}
          </p>

          <div className="mt-6 grid sm:grid-cols-2 gap-6 items-center bg-[#0B1225]/90 rounded-2xl border border-blue-400/20 p-5">
            <div className="flex justify-center">
              <QrRevealCard className="p-2.5 rounded-xl bg-white shadow-[0_0_24px_rgba(0,217,255,0.22)]">
                <img
                  src={confirmed.qrDataUrl}
                  alt={`Signed QR code for ${b.tokenNumber}`}
                  className="w-40 h-40"
                />
              </QrRevealCard>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <p className="text-slate-400">Booking Reference</p>
                <p className="font-mono font-bold text-white">{b.bookingCode}</p>
              </div>
              <div>
                <p className="text-slate-400">Beneficiary</p>
                <p className="font-semibold text-white">
                  {b.beneficiaryName} ({b.beneficiaryRelation})
                </p>
              </div>
              <div>
                <p className="text-slate-400">Date &amp; Slot</p>
                <p className="font-semibold text-white">
                  {b.bookingDate} · {b.timeSlot}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Counter &amp; Position</p>
                <p className="font-semibold text-white">
                  {b.counterName} · Position <span className="font-mono tabular-nums text-cyan-300">#{b.queuePosition}</span> · Est.{' '}
                  <span className="font-mono tabular-nums">{b.estimatedWaitMinutes} min</span>
                </p>
              </div>
              {b.isSeniorPriority && (
                <p className="font-semibold text-amber-300">Senior Citizen Priority Requested (verified at counter)</p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/customer/track/${b.id}`}
              className="ql-neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              <Radio className="w-4 h-4" />
              Step 6: Track Live Queue
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/customer/notifications"
              className="ql-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              <Bell className="w-4 h-4 text-cyan-300" />
              Step 7: Turn Alerts
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                setError('');
                setActiveJourneyStep(3);
              }}
              className="ql-btn-tertiary px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              Book Another Token
            </button>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout activeStep={activeJourneyStep}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              {activeJourneyStep === 4
                ? 'Step 4 of 7 · Join Queue or Book Appointment'
                : 'Step 3 of 7 · Select Service & Prepare Visit'}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white">
              Select Service &amp; Generate Digital Token
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Confirm your organisation, pick an available service, choose whether to join the live queue now or schedule an appointment, and generate your signed QR token.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={voiceOpen}
            onClick={() => setVoiceOpen((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 ${
              voiceOpen ? 'ql-neon-btn' : 'ql-btn-secondary'
            }`}
          >
            <Mic className="w-4 h-4 text-cyan-300" />
            {voiceOpen ? 'Hide Voice Helper' : 'Voice-Assisted Booking'}
          </button>
        </div>

        {/* Guided Section Jump Bar */}
        <nav aria-label="Booking sections" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'book-step-1', num: 'A', label: 'Filter Region', ready: true, done: Boolean(selectedOrg), step: 3 },
            { id: 'book-step-2', num: 'B', label: 'Organisation & Branch', ready: true, done: Boolean(selectedBranch), step: 3 },
            { id: 'book-step-3', num: '3', label: 'Select Service', ready: Boolean(selectedBranch), done: Boolean(selectedService), step: 3 },
            { id: 'book-step-4', num: '4', label: 'Join Queue / Book', ready: Boolean(selectedService), done: false, step: 4 },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              disabled={!st.ready}
              onClick={() => {
                setActiveJourneyStep(st.step);
                document.getElementById(st.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={`px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition-all flex items-center gap-2 ${
                st.done
                  ? 'border-cyan-400/45 bg-[#246BFD]/15 text-white hover:border-cyan-300/75'
                  : st.ready
                    ? 'border-[#F2F6FF]/20 bg-[#0B1225]/85 text-slate-200 hover:border-cyan-400/45 hover:text-white'
                    : 'border-[#F2F6FF]/10 bg-[#0B1225]/45 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] shrink-0 ${
                  st.done ? 'bg-[#246BFD] text-white' : 'bg-[#F2F6FF]/10 text-cyan-300'
                }`}
              >
                {st.num}
              </span>
              <span className="truncate">{st.label}</span>
            </button>
          ))}
        </nav>

        {/* Voice-Assisted Booking Panel */}
        {voiceOpen && (
          <div className="ql-glass-strong rounded-2xl border-cyan-400/35 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-mono font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              Voice-Assisted Intent Parser (Review Before Confirming)
            </div>
            <p className="text-xs text-slate-300">
              Speak or type what you need — e.g. &ldquo;Book a hospital OPD token in Bhopal tomorrow morning for senior
              citizen&rdquo;. SmartQueue pre-fills your form so you can review and confirm safely.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={voiceInput}
                onChange={(e) => setVoiceInput(e.target.value)}
                placeholder="Speak or type your booking request..."
                className="flex-1 px-3.5 py-2.5 rounded-lg ql-input text-sm"
              />
              <button
                type="button"
                onClick={handleVoiceMic}
                className="ql-btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                {voiceListening ? <MicOff className="w-4 h-4 text-rose-300 animate-pulse" /> : <Mic className="w-4 h-4 text-cyan-300" />}
                {voiceListening ? 'Listening...' : 'Speak'}
              </button>
              <button
                type="button"
                onClick={handleParseVoice}
                disabled={voiceParsing || !voiceInput.trim()}
                className="ql-neon-btn inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                {voiceParsing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {voiceParsing ? 'Matching...' : 'Pre-fill Booking Form'}
              </button>
            </div>
            {voiceFeedback && (
              <p className="text-xs text-cyan-200 bg-[#0B1225] border border-cyan-400/30 rounded-lg px-3.5 py-2.5">
                {voiceFeedback}
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-sm text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Region & Category */}
          <div id="book-step-1" className="ql-glass rounded-2xl p-5 sm:p-6 space-y-5 scroll-mt-24">
            <h2 className="text-base font-display font-bold text-white">
              Step 1 — Filter by Region &amp; Organisation Category
            </h2>
            <RegionSelector value={region} onChange={setRegion} />

            <div className="pt-3 border-t border-blue-400/15">
              <label className="block text-xs font-semibold text-slate-300 mb-2">Organisation Category</label>
              <div className="flex flex-wrap gap-2">
                {['All', ...categories].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all active:scale-[0.97] ${
                        active
                          ? 'bg-gradient-to-r from-[#246BFD] to-[#1D4ED8] text-white border-cyan-400/60 shadow-[0_4px_14px_rgba(36,107,253,0.35)]'
                          : 'bg-[#0B1225] text-slate-200 border-[#F2F6FF]/20 hover:border-cyan-400/50 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 2: Organisation & Branch */}
          <div id="book-step-2" className="ql-glass rounded-2xl p-5 sm:p-6 space-y-5 scroll-mt-24">
            <h2 className="text-base font-display font-bold text-white">
              Step 2 — Select Approved Organisation &amp; Branch
            </h2>

            {loadingOrgs ? (
              <p className="text-sm text-slate-400">Loading matching approved organisations...</p>
            ) : orgs.length === 0 ? (
              <div className="rounded-xl bg-[#0B1225] border border-blue-400/20 p-4 text-sm text-slate-300">
                No approved organisations matched this exact region filter. Try clearing Locality or City above.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Organisation</label>
                  <select
                    required
                    value={selectedOrgId}
                    onChange={(e) => setSelectedOrgId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                  >
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Branch</label>
                  <select
                    required
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} — {b.locality}, {b.city} ({b.crowd.waitingCount} waiting)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {selectedBranch && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      {selectedBranch.address} · {selectedBranch.city}, {selectedBranch.state}
                    </p>
                    <p className="text-slate-300 mt-0.5">{selectedBranch.crowd.explanation}</p>
                  </div>
                  <div className="shrink-0 font-mono tabular-nums text-right">
                    <p className="font-bold text-cyan-300">{selectedBranch.crowd.label}</p>
                    <p className="text-slate-400">
                      {selectedBranch.crowd.estimatedWaitMinutes !== null
                        ? `~${selectedBranch.crowd.estimatedWaitMinutes} min est.`
                        : 'Wait estimate pending data'}
                    </p>
                    {branchHeatmap && (
                      <button
                        type="button"
                        onClick={() => setShowHeatmap((v) => !v)}
                        className="ql-btn-tertiary mt-1 px-2 py-0.5 rounded-md text-[11px] font-semibold"
                      >
                        {showHeatmap ? 'Hide Live Heatmap' : 'View Live Queue Heatmap'}
                      </button>
                    )}
                  </div>
                </div>

                {branchHeatmap && branchHeatmap.recommendedQuietHours.length > 0 && (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-emerald-200">
                      <strong className="text-white">Quieter hours from live data:</strong>{' '}
                      {branchHeatmap.recommendedQuietHours.join(' · ')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {branchHeatmap.recommendedQuietHours.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => {
                            const match = TIME_SLOTS.find((s) => s.startsWith(slot.slice(0, 2)));
                            if (match) {
                              setTimeSlot(match);
                              setBookingMode('appointment');
                            }
                          }}
                          className="ql-btn-secondary px-2.5 py-1 rounded-lg text-[11px] font-semibold"
                        >
                          Pick {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {showHeatmap && branchHeatmap && (
                  <LiveHeatmapPanel
                    heatmap={branchHeatmap}
                    compact
                    onSelectQuietHour={(slot) => {
                      const match = TIME_SLOTS.find((s) => s.startsWith(slot.slice(0, 2)));
                      if (match) {
                        setTimeSlot(match);
                        setBookingMode('appointment');
                      }
                    }}
                  />
                )}
              </div>
            )}

            {fasterAlternative && (
              <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-cyan-100">
                <div>
                  <p className="font-semibold text-white">Faster Nearby Branch Suggestion</p>
                  <p className="mt-0.5">
                    {fasterAlternative.name} ({fasterAlternative.city}) currently has a shorter estimated wait (
                    {fasterAlternative.crowd.estimatedWaitMinutes} min vs{' '}
                    {selectedBranch?.crowd.estimatedWaitMinutes} min).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBranchId(fasterAlternative.id)}
                  className="ql-neon-btn px-3.5 py-2 rounded-lg font-semibold whitespace-nowrap shrink-0"
                >
                  Switch to {fasterAlternative.name}
                </button>
              </div>
            )}
          </div>

          {/* Step 3: Select Service & Required Documents */}
          {selectedBranch && (
            <div id="book-step-3" className="ql-glass rounded-2xl p-5 sm:p-6 space-y-5 scroll-mt-24">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-300">
                    Step 3 of 7 · Select Service
                  </p>
                  <h2 className="text-base font-display font-bold text-white mt-0.5">
                    Available Services at {selectedOrg?.name} — {selectedBranch.name}
                  </h2>
                </div>
                {selectedService && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveJourneyStep(4);
                      document.getElementById('book-step-4')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    Continue to Step 4 <ArrowRight className="w-3.5 h-3.5 text-cyan-300" />
                  </button>
                )}
              </div>

              {/* Visual Service Cards */}
              {services.length > 0 && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {services.map((s) => {
                    const isSelected = s.id === selectedServiceId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedServiceId(s.id);
                          setActiveJourneyStep(3);
                        }}
                        className={`text-left rounded-xl border p-4 transition-all ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#246BFD]/25 to-[#00D9FF]/12 border-cyan-300/75 shadow-[0_6px_20px_rgba(36,107,253,0.28)]'
                            : 'bg-[#0B1225]/85 border-[#F2F6FF]/14 hover:border-cyan-400/45'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-white">{s.name}</p>
                          <span className="font-mono text-[11px] font-semibold text-cyan-300 tabular-nums shrink-0">
                            ~{s.avgDurationMinutes} min
                          </span>
                        </div>
                        {s.description && (
                          <p className="mt-1 text-xs text-slate-300 line-clamp-2">{s.description}</p>
                        )}
                        <p className="mt-2 text-[11px] text-slate-400">
                          {s.documents.length > 0
                            ? `${s.documents.length} document${s.documents.length > 1 ? 's' : ''} listed`
                            : 'No pre-visit documents required'}
                          {s.priorityEligible ? ' · Senior priority eligible' : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedService && selectedService.documents.length > 0 && (
                <div className="rounded-xl border border-blue-400/20 bg-[#0B1225]/90 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-cyan-300" />
                    <p className="text-xs font-bold text-white">
                      Pre-Visit Document Checklist for {selectedService.name}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {selectedService.documents.map((docItem) => (
                      <label
                        key={docItem.id}
                        className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={preparedDocs.includes(docItem.name)}
                          onChange={() => handleToggleDoc(docItem.name)}
                          className="mt-0.5 rounded border-blue-400/40 bg-[#070B18] text-[#246BFD]"
                        />
                        <span>
                          <strong className="text-white">{docItem.name}</strong>
                          {docItem.required ? ' (Required)' : ' (Optional)'} — {docItem.instructions}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Join Queue / Book Appointment & Generate Token */}
          {selectedService && (
            <div id="book-step-4" className="ql-glass rounded-2xl p-5 sm:p-6 space-y-5 scroll-mt-24">
              <div>
                <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-300">
                  Step 4 of 7 · Join Queue / Book Appointment
                </p>
                <h2 className="text-base font-display font-bold text-white mt-0.5">
                  Choose How You Would Like to Visit
                </h2>
              </div>

              {/* 2-Option Mode Selector */}
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={bookingMode === 'live_queue'}
                  onClick={() => handleSelectBookingMode('live_queue')}
                  className={`text-left rounded-xl border p-4 transition-all ${
                    bookingMode === 'live_queue'
                      ? 'bg-gradient-to-r from-[#246BFD]/28 to-[#00D9FF]/15 border-cyan-300/75 shadow-[0_6px_22px_rgba(36,107,253,0.3)]'
                      : 'bg-[#0B1225]/80 border-[#F2F6FF]/15 hover:border-cyan-400/45'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Zap className="w-4 h-4 text-cyan-300 shrink-0" />
                    Join Live Queue Now
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Enter today&rsquo;s active queue immediately ({getNearestTodaySlot()}) and get your real-time token position.
                  </p>
                </button>

                <button
                  type="button"
                  aria-pressed={bookingMode === 'appointment'}
                  onClick={() => handleSelectBookingMode('appointment')}
                  className={`text-left rounded-xl border p-4 transition-all ${
                    bookingMode === 'appointment'
                      ? 'bg-gradient-to-r from-[#246BFD]/28 to-[#00D9FF]/15 border-cyan-300/75 shadow-[0_6px_22px_rgba(36,107,253,0.3)]'
                      : 'bg-[#0B1225]/80 border-[#F2F6FF]/15 hover:border-cyan-400/45'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Calendar className="w-4 h-4 text-cyan-300 shrink-0" />
                    Book Scheduled Appointment
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Pick a specific visit date and preferred time slot in advance to avoid peak-hour crowding.
                  </p>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Counter Assignment</label>
                  <select
                    value={selectedCounterId}
                    onChange={(e) => {
                      setSelectedCounterId(e.target.value);
                      setActiveJourneyStep(4);
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                  >
                    <option value="">Auto-assign fastest counter</option>
                    {compatibleCounters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>

                {bookingMode === 'appointment' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        <Calendar className="w-3.5 h-3.5 inline mr-1 text-cyan-300" />
                        Visit Date
                      </label>
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().slice(0, 10)}
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        <Clock className="w-3.5 h-3.5 inline mr-1 text-cyan-300" />
                        Preferred Time Slot
                      </label>
                      <select
                        required
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="sm:col-span-2 rounded-xl bg-[#0B1225]/85 border border-cyan-400/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-white">Live Queue Allocation</p>
                      <p className="text-slate-300 mt-0.5">
                        Today ({bookingDate}) · Active Window: <strong className="text-cyan-300">{timeSlot}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectBookingMode('appointment')}
                      className="ql-btn-tertiary px-2.5 py-1 rounded-lg text-xs font-semibold"
                    >
                      Pick different time →
                    </button>
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    <Users className="w-3.5 h-3.5 inline mr-1 text-cyan-300" />
                    Who is this token for?
                  </label>
                  <select
                    value={beneficiaryType}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBeneficiaryType(val);
                      if (val !== 'self') {
                        const fm = family.find((f) => f.id === val);
                        if (fm?.isSenior) setIsSeniorPriority(true);
                      }
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg ql-input"
                  >
                    <option value="self">Myself ({user?.fullName})</option>
                    {family.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.fullName} — {f.relationship} (Age {f.age})
                      </option>
                    ))}
                  </select>
                  <Link
                    to="/customer/family"
                    className="ql-btn-tertiary mt-1.5 inline-flex items-center px-2 py-1 -ml-2 rounded-md text-xs font-semibold"
                  >
                    + Add parent or dependant profile
                  </Link>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-blue-400/20 bg-[#0B1225]/90 p-4">
                  <input
                    id="senior-priority-toggle"
                    type="checkbox"
                    disabled={!selectedService.priorityEligible}
                    checked={isSeniorPriority && selectedService.priorityEligible}
                    onChange={(e) => setIsSeniorPriority(e.target.checked)}
                    className="mt-1 rounded border-blue-400/40 bg-[#070B18] text-[#246BFD]"
                  />
                  <label htmlFor="senior-priority-toggle" className="text-xs cursor-pointer">
                    <span className="font-semibold text-white flex items-center gap-1.5">
                      <Accessibility className="w-4 h-4 text-cyan-300" />
                      Request Senior Citizen Priority Queue (60+)
                    </span>
                    <span className="block text-slate-300 mt-1">
                      {selectedService.priorityEligible
                        ? 'Interleaved fairly with standard tokens and verified by branch staff upon arrival.'
                        : 'Senior priority is disabled for this specific service.'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-blue-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-slate-300">
                  {bookingMode === 'live_queue' ? 'Joining live queue for ' : 'Booking appointment for '}
                  <strong className="text-white">{selectedService.name}</strong> at{' '}
                  <strong className="text-white">{selectedBranch?.name}</strong> on{' '}
                  <strong className="text-cyan-300">
                    {bookingDate} ({timeSlot})
                  </strong>
                  .
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="ql-neon-btn inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold whitespace-nowrap"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ticket className="w-4 h-4" />}
                  {submitting ? 'Generating Token...' : 'Step 5: Generate Token & QR Code'}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </CustomerLayout>
  );
};
