import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BellRing,
  Building2,
  CheckCircle2,
  Clock,
  MousePointerClick,
  Pause,
  Play,
  QrCode,
  Smartphone,
  Sparkles,
  Stethoscope,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { MOTION_EASE } from './MotionPrimitives.tsx';

interface StoryBeat {
  id: number;
  shortLabel: string;
  title: string;
  caption: string;
  badge: string;
  icon: React.ReactNode;
}

const STORY_BEATS: StoryBeat[] = [
  {
    id: 1,
    shortLabel: 'Open App',
    title: 'Open SmartQueue from Home',
    caption: 'Start comfortably from your sofa on your smartphone instead of waiting in a crowded lobby.',
    badge: 'Step 01 · Open App',
    icon: <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 2,
    shortLabel: 'Organisation',
    title: 'Select an Approved Organisation',
    caption: 'Pick a verified hospital, bank, clinic, or civic centre near you with live crowd clarity.',
    badge: 'Step 02 · Organisation',
    icon: <Building2 className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 3,
    shortLabel: 'Service',
    title: 'Select Your Service Counter',
    caption: 'Choose the exact service desk such as General OPD Consultation with transparent wait times.',
    badge: 'Step 03 · Service',
    icon: <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 4,
    shortLabel: 'Book Token',
    title: 'Tap "Book Token" Instantly',
    caption: 'Confirm your live queue entry in one tap — zero paper slips or physical desk queues.',
    badge: 'Step 04 · Book Token',
    icon: <MousePointerClick className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 5,
    shortLabel: 'Token Card',
    title: 'Digital Token Card Appears',
    caption: 'Your atomic sequential token OPD-014 is issued immediately on your smartphone screen.',
    badge: 'Step 05 · Digital Token',
    icon: <Ticket className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 6,
    shortLabel: 'QR Code',
    title: 'Signed QR Code Appears on Card',
    caption: 'An HMAC-SHA256 signed QR verification pass renders with zero exposed personal data.',
    badge: 'Step 06 · Signed QR',
    icon: <QrCode className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 7,
    shortLabel: 'Wait Time',
    title: 'Live Estimated Waiting Time Displays',
    caption: 'Watch customers ahead and live AI wait time update automatically as counters progress.',
    badge: 'Step 07 · Live ETA',
    icon: <Clock className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 8,
    shortLabel: 'Turn Alert',
    title: 'Notification: "Your turn is approaching"',
    caption: 'Receive an instant alert when only 3 people remain ahead so you leave right on time.',
    badge: 'Step 08 · Turn Alert',
    icon: <BellRing className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    id: 9,
    shortLabel: 'Skip Line',
    title: 'Skip the Line. Book from Anywhere.',
    caption: 'Walk straight past the long physical queue to Counter 02 and get served immediately.',
    badge: 'Step 09 · Zero Wait',
    icon: <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

const QR_MATRIX: number[][] = [
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0],
  [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0],
  [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0],
  [1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1],
  [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1],
];

const BEAT_DURATION_MS = 2500;

/**
 * Continuous Looping 9-Step Animated SmartQueue Token-Booking Demonstration.
 * Shows the complete journey from opening SmartQueue at home through selecting org/service,
 * clicking "Book Token", digital token + QR + wait time + "Your turn is approaching" alert,
 * finishing with "Skip the Line. Book from Anywhere."
 */
export const HeroStoryAnimation: React.FC = () => {
  const { accessibility } = useApp();
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const paused = !isPlaying || accessibility.reducedMotion;

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % STORY_BEATS.length);
    }, BEAT_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  const currentBeat = STORY_BEATS[stepIndex];
  const step = currentBeat.id; // 1..9
  const isFinale = step === 9;

  return (
    <div
      className="relative w-full rounded-3xl ql-glass-strong border border-[#F2F6FF]/24 p-4 sm:p-5 overflow-hidden shadow-[0_28px_70px_-28px_rgba(0,0,0,0.88)]"
      aria-label="Animated SmartQueue demonstration showing how to book a digital queue token from home and skip the line"
    >
      {/* Ambient Breathing Glows */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.35, 0.7, 0.35], scale: [1, 1.08, 1] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#00D9FF]/18 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.4, 0.75, 0.4], scale: [1, 1.06, 1] }}
        transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#246BFD]/22 blur-3xl"
      />

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-blue-400/15">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#00D9FF] shadow-[0_0_10px_#00D9FF]" />
            <p className="text-[11px] font-mono font-semibold text-cyan-300 tracking-wide">
              {currentBeat.badge}
            </p>
          </div>
          <p className="text-xs sm:text-sm font-display font-bold text-[#F2F6FF] truncate mt-0.5">
            Skip the Line. Book from Anywhere.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          aria-label={!paused ? 'Pause animation' : 'Play animation'}
          className="ql-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0"
        >
          {!paused ? (
            <>
              <Pause className="w-3 h-3 text-cyan-300" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 text-cyan-300" aria-hidden="true" />
              <span>Play</span>
            </>
          )}
        </button>
      </div>

      {/* Main Stage */}
      <div className="relative z-10 rounded-2xl bg-[#070B18]/94 border border-blue-400/25 overflow-hidden">
        {/* Continuous Step Progress Bar */}
        <div className="h-1 w-full bg-slate-900 overflow-hidden">
          <motion.div
            key={`progress-${stepIndex}-${paused ? 'paused' : 'play'}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: paused ? 1 : 1 }}
            transition={{ duration: paused ? 0.1 : BEAT_DURATION_MS / 1000, ease: 'linear' }}
            style={{ transformOrigin: 'left' }}
            className="h-full w-full bg-gradient-to-r from-[#246BFD] via-[#00D9FF] to-[#F2F6FF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 items-center min-h-[312px] sm:min-h-[330px]">
          {/* LEFT ILLUSTRATION STAGE */}
          <div className="sm:col-span-6 relative h-[230px] sm:h-[276px] flex items-center justify-center">
            <AnimatePresence mode="wait">
              {!isFinale ? (
                <motion.div
                  key="home-scene"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.34, ease: MOTION_EASE }}
                  className="w-full h-full flex flex-col items-center justify-center"
                >
                  <svg
                    viewBox="0 0 280 230"
                    className="w-full h-full max-w-[280px]"
                    role="img"
                    aria-label="Person sitting comfortably at home booking a SmartQueue token on their smartphone"
                  >
                    <defs>
                      <radialGradient id="sqLampGlow" cx="50%" cy="20%" r="70%">
                        <stop offset="0%" stopColor="#00D9FF" stopOpacity="0.32" />
                        <stop offset="65%" stopColor="#246BFD" stopOpacity="0.1" />
                        <stop offset="100%" stopColor="#070B18" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="sqSofaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#1E3A8A" />
                        <stop offset="100%" stopColor="#0F1D44" />
                      </linearGradient>
                      <linearGradient id="sqPhoneGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#00D9FF" />
                        <stop offset="100%" stopColor="#246BFD" />
                      </linearGradient>
                    </defs>

                    <rect x="16" y="16" width="248" height="198" rx="18" fill="#0B1225" stroke="rgba(56,189,248,0.24)" />
                    <rect x="34" y="30" width="76" height="58" rx="8" fill="#0E1B3B" stroke="rgba(148,163,184,0.24)" />
                    <line x1="72" y1="30" x2="72" y2="88" stroke="rgba(148,163,184,0.22)" />
                    <line x1="34" y1="59" x2="110" y2="59" stroke="rgba(148,163,184,0.22)" />
                    <circle cx="52" cy="45" r="5" fill="#F2F6FF" opacity="0.9" />
                    <circle cx="92" cy="44" r="1.6" fill="#00D9FF" />
                    <circle cx="84" cy="70" r="1.4" fill="#93C5FD" />

                    {/* Floor lamp */}
                    <line x1="226" y1="74" x2="226" y2="188" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
                    <ellipse cx="226" cy="188" rx="14" ry="4" fill="#334155" />
                    <path d="M210 76 L242 76 L236 52 L216 52 Z" fill="#1E293B" stroke="#00D9FF" strokeOpacity="0.5" />
                    <ellipse cx="226" cy="112" rx="58" ry="54" fill="url(#sqLampGlow)" />

                    {/* Cozy Sofa */}
                    <rect x="44" y="116" width="152" height="58" rx="14" fill="url(#sqSofaGrad)" stroke="rgba(125,211,252,0.28)" />
                    <rect x="32" y="138" width="22" height="44" rx="9" fill="#172A5E" stroke="rgba(125,211,252,0.24)" />
                    <rect x="186" y="138" width="22" height="44" rx="9" fill="#172A5E" stroke="rgba(125,211,252,0.24)" />
                    <rect x="44" y="156" width="152" height="28" rx="10" fill="#152554" />
                    <line x1="50" y1="184" x2="50" y2="195" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
                    <line x1="190" y1="184" x2="190" y2="195" stroke="#475569" strokeWidth="4" strokeLinecap="round" />

                    {/* Relaxed Person on Sofa */}
                    <path d="M112 158 C128 160 144 166 154 184" stroke="#38BDF8" strokeWidth="10" strokeLinecap="round" fill="none" opacity="0.9" />
                    <path d="M104 160 C118 166 132 174 138 188" stroke="#246BFD" strokeWidth="10" strokeLinecap="round" fill="none" />
                    <path d="M88 122 C88 108 118 108 120 124 L124 156 L86 156 Z" fill="#246BFD" />
                    <circle cx="104" cy="96" r="14" fill="#F2F6FF" />
                    <path d="M91 93 C93 80 116 80 118 93 C112 88 98 88 91 93 Z" fill="#0B1225" />
                    <path d="M115 126 Q134 136 146 124" stroke="#F2F6FF" strokeWidth="6" strokeLinecap="round" fill="none" />

                    {/* Animated Floating Smartphone in Hand */}
                    <motion.g
                      animate={{ y: [0, -3.5, 0] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <rect
                        x="144"
                        y="102"
                        width="20"
                        height="32"
                        rx="4"
                        fill="#070B18"
                        stroke="#00D9FF"
                        strokeWidth="2"
                      />
                      <rect
                        x="147"
                        y="106"
                        width="14"
                        height="22"
                        rx="2"
                        fill="url(#sqPhoneGlow)"
                        opacity="0.95"
                      />
                    </motion.g>

                    {/* Live Cloud Signal Waves */}
                    <motion.g
                      animate={{ opacity: [0.3, 1, 0.3], x: [0, 3, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <path d="M170 112 Q190 100 212 110" stroke="#00D9FF" strokeWidth="2" strokeDasharray="4 4" fill="none" className="ql-dash-flow" />
                      <path d="M170 120 Q194 114 218 124" stroke="#246BFD" strokeWidth="2" strokeDasharray="4 4" fill="none" className="ql-dash-flow" />
                    </motion.g>

                    {/* Floating Token Pill popping out of phone on steps 5-7 */}
                    {step >= 5 && step <= 7 && (
                      <motion.g
                        initial={{ opacity: 0, y: 12, scale: 0.85 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.38, ease: MOTION_EASE }}
                      >
                        <rect x="128" y="34" width="124" height="42" rx="10" fill="#0F2250" stroke="#00D9FF" strokeWidth="1.6" />
                        <text x="140" y="51" fill="#00D9FF" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                          TOKEN ISSUED
                        </text>
                        <text x="140" y="66" fill="#F2F6FF" fontSize="11.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                          OPD-014 · 12m
                        </text>
                      </motion.g>
                    )}

                    {/* Floating Alert Pop on Step 8 */}
                    {step === 8 && (
                      <motion.g
                        initial={{ opacity: 0, y: -12, scale: 0.88 }}
                        animate={{ opacity: 1, y: [0, -3, 0], scale: 1 }}
                        transition={{ duration: 0.45, ease: MOTION_EASE }}
                      >
                        <rect x="116" y="30" width="142" height="46" rx="10" fill="#132B66" stroke="#00D9FF" strokeWidth="2" />
                        <text x="128" y="48" fill="#00D9FF" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                          LIVE ALERT
                        </text>
                        <text x="128" y="64" fill="#FFFFFF" fontSize="9.5" fontFamily="DM Sans, sans-serif" fontWeight="700">
                          Your turn is approaching
                        </text>
                      </motion.g>
                    )}

                    <g transform="translate(26, 196)">
                      <text x="0" y="10" fill="#67E8F9" fontSize="9.2" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                        {step === 8
                          ? 'ALERT RECEIVED · TIME TO HEAD OUT'
                          : 'COMFORTABLY AT HOME · ZERO QUEUE WAIT'}
                      </text>
                    </g>
                  </svg>
                </motion.div>
              ) : (
                <motion.div
                  key="org-skip-scene"
                  initial={{ opacity: 0, x: 18, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 18 }}
                  transition={{ duration: 0.4, ease: MOTION_EASE }}
                  className="w-full h-full flex flex-col items-center justify-center"
                >
                  <svg
                    viewBox="0 0 280 230"
                    className="w-full h-full max-w-[280px]"
                    role="img"
                    aria-label="Customer skipping the long physical line and walking straight to Counter 02"
                  >
                    <rect x="16" y="16" width="248" height="198" rx="18" fill="#0B1225" stroke="rgba(0,217,255,0.45)" />

                    {/* Counter 02 Desk */}
                    <rect x="160" y="40" width="88" height="60" rx="10" fill="#132652" stroke="#00D9FF" strokeWidth="1.8" />
                    <text x="172" y="60" fill="#00D9FF" fontSize="9" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                      COUNTER 02
                    </text>
                    <text x="172" y="79" fill="#F2F6FF" fontSize="14.5" fontFamily="JetBrains Mono, monospace" fontWeight="800">
                      OPD-014
                    </text>
                    <text x="172" y="92" fill="#6EE7B7" fontSize="8.5" fontFamily="DM Sans, sans-serif" fontWeight="700">
                      QR Verified ✓
                    </text>

                    {/* Long Physical Queue Skipped */}
                    <text x="28" y="138" fill="#94A3B8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                      PHYSICAL LINE SKIPPED
                    </text>
                    {[38, 60, 82, 104, 126].map((cx, idx) => (
                      <g key={cx} opacity={0.4 - idx * 0.04}>
                        <circle cx={cx} cy={156} r="6" fill="#64748B" />
                        <rect x={cx - 5} y={164} width="10" height="16" rx="4" fill="#475569" />
                      </g>
                    ))}
                    <line x1="28" y1="184" x2="140" y2="184" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 3" />

                    {/* Fast Cyan Express Path */}
                    <motion.path
                      d="M34 94 C76 94 102 72 152 72"
                      stroke="#00D9FF"
                      strokeWidth="3"
                      strokeDasharray="6 4"
                      fill="none"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.75, ease: MOTION_EASE }}
                    />

                    {/* Customer Gliding Directly to Counter */}
                    <motion.g
                      initial={{ x: -72, opacity: 0.2 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.72, ease: MOTION_EASE }}
                    >
                      <circle cx="134" cy="64" r="9" fill="#F2F6FF" />
                      <rect x="126" y="75" width="16" height="24" rx="6" fill="#246BFD" />
                      <rect x="143" y="74" width="10" height="15" rx="2" fill="#00D9FF" />
                    </motion.g>

                    <text x="26" y="205" fill="#6EE7B7" fontSize="9.2" fontFamily="JetBrains Mono, monospace" fontWeight="700">
                      SKIP THE LINE · BOOK FROM ANYWHERE
                    </text>
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* RIGHT SMARTPHONE MOCKUP: Animated Live App Sequence (Steps 1–9) */}
          <div className="sm:col-span-6 flex items-center justify-center">
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full max-w-[274px] rounded-[28px] bg-[#0B1225] border-2 border-[#F2F6FF]/26 p-3 shadow-[0_24px_56px_-18px_rgba(36,107,253,0.62)]"
            >
              {/* Phone Top Bar */}
              <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-blue-400/15 text-[10px] font-mono text-slate-400">
                <span className="text-cyan-300 font-bold">SmartQueue</span>
                <span className="w-12 h-1.5 rounded-full bg-slate-700" aria-hidden="true" />
                <span className="tabular-nums text-slate-300">09:42</span>
              </div>

              {/* Dynamic Animated Screen */}
              <div className="min-h-[224px] flex flex-col justify-between relative overflow-hidden">
                <AnimatePresence mode="wait">
                  {/* Step 1: Open SmartQueue on Smartphone */}
                  {step === 1 && (
                    <motion.div
                      key="screen-1"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.32, ease: MOTION_EASE }}
                      className="flex-1 flex flex-col items-center justify-center text-center py-4 space-y-3"
                    >
                      <motion.div
                        initial={{ scale: 0.7, rotate: -8 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ duration: 0.45, ease: MOTION_EASE }}
                        className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#246BFD] via-[#00D9FF] to-[#F2F6FF] flex items-center justify-center text-[#070B18] text-2xl font-display font-extrabold shadow-[0_0_28px_rgba(0,217,255,0.55)]"
                      >
                        S
                      </motion.div>
                      <div>
                        <p className="text-sm font-display font-extrabold text-white">SmartQueue</p>
                        <p className="text-[11px] text-cyan-300 font-mono mt-0.5">Opening from Home...</p>
                        <p className="text-[11px] text-slate-300 mt-1.5 px-2">
                          Hospitals · Banks · Clinics · Civic Centres
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 2: Select an Organisation */}
                  {step === 2 && (
                    <motion.div
                      key="screen-2"
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.3, ease: MOTION_EASE }}
                      className="space-y-2 py-1 relative"
                    >
                      <p className="text-[10px] font-mono text-cyan-300 uppercase font-semibold">
                        1. Select Organisation
                      </p>
                      <motion.div
                        initial={{ borderColor: 'rgba(96,165,250,0.2)', scale: 0.98 }}
                        animate={{ borderColor: 'rgba(0,217,255,0.85)', scale: 1 }}
                        transition={{ delay: 0.35, duration: 0.3 }}
                        className="rounded-xl bg-[#246BFD]/22 border p-2.5 shadow-[0_0_18px_rgba(0,217,255,0.25)] relative"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">City Care Hospital</span>
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.45, duration: 0.25 }}
                          >
                            <CheckCircle2 className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                          </motion.span>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5">Central Branch · Low Crowd</p>
                      </motion.div>
                      <div className="rounded-xl bg-[#070B18] border border-blue-400/15 p-2.5 opacity-60">
                        <p className="text-xs font-semibold text-slate-200">National Civic Bank</p>
                        <p className="text-[10px] text-slate-400">Main Square · Moderate</p>
                      </div>
                      <div className="rounded-xl bg-[#070B18] border border-blue-400/15 p-2 opacity-45">
                        <p className="text-xs font-semibold text-slate-300">Seva Kendra Office</p>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 3: Select a Service */}
                  {step === 3 && (
                    <motion.div
                      key="screen-3"
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.3, ease: MOTION_EASE }}
                      className="space-y-2 py-1"
                    >
                      <p className="text-[10px] font-mono text-cyan-300 uppercase font-semibold">
                        2. Select Service
                      </p>
                      <p className="text-[11px] text-slate-300 font-medium">City Care Hospital</p>
                      <motion.div
                        initial={{ scale: 0.97, opacity: 0.7 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.25, duration: 0.3 }}
                        className="rounded-xl bg-gradient-to-r from-[#246BFD]/30 to-[#00D9FF]/18 border border-cyan-300/80 p-2.5 shadow-[0_0_20px_rgba(0,217,255,0.28)]"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">General OPD Consultation</span>
                          <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
                        </div>
                        <p className="text-[10px] text-cyan-200 font-mono mt-1">Counter 02 · Est. ~12 min</p>
                      </motion.div>
                      <div className="rounded-xl bg-[#070B18] border border-blue-400/15 p-2.5 opacity-60">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">Diagnostics &amp; Lab</span>
                          <span className="font-mono text-[10px] text-slate-400">~18 min</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 4: Click "Book Token" with Animated Tap Pointer & Ripple */}
                  {step === 4 && (
                    <motion.div
                      key="screen-4"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.28, ease: MOTION_EASE }}
                      className="space-y-3 py-1 relative"
                    >
                      <p className="text-[10px] font-mono text-cyan-300 uppercase font-semibold">
                        3. Ready to Join Queue
                      </p>
                      <div className="rounded-xl bg-[#070B18] border border-blue-400/20 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Organisation</span>
                          <span className="font-semibold text-white">City Care Hospital</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Service</span>
                          <span className="font-semibold text-white">General OPD</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Counter</span>
                          <span className="font-semibold text-cyan-300">Counter 02</span>
                        </div>
                      </div>

                      <div className="relative">
                        <motion.div
                          animate={{ scale: [1, 0.93, 1.03, 1] }}
                          transition={{ duration: 1.1, delay: 0.45, ease: MOTION_EASE }}
                          className="ql-neon-btn w-full py-2.5 rounded-xl text-center text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          Book Token
                        </motion.div>
                        {/* Animated Tap Ripple */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-cyan-300 ql-tap-ripple"
                        />
                        <motion.div
                          aria-hidden="true"
                          initial={{ x: 26, y: 20, opacity: 0 }}
                          animate={{ x: 0, y: 0, opacity: 1 }}
                          transition={{ duration: 0.45, ease: MOTION_EASE }}
                          className="pointer-events-none absolute right-4 -bottom-2 text-white drop-shadow-[0_2px_8px_rgba(0,217,255,0.9)]"
                        >
                          <MousePointerClick className="w-5 h-5 text-cyan-200" />
                        </motion.div>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 5: Digital Token Card Appears with Token Number */}
                  {step === 5 && (
                    <motion.div
                      key="screen-5"
                      initial={{ opacity: 0, scale: 0.82, y: 22 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.4, ease: MOTION_EASE }}
                      className="flex-1 flex flex-col justify-center py-2"
                    >
                      <div className="rounded-2xl bg-gradient-to-br from-[#142961] via-[#0F1E49] to-[#0B1225] border border-cyan-300/65 p-4 text-center shadow-[0_0_32px_rgba(0,217,255,0.3)] space-y-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-300 uppercase">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Digital Token Issued
                        </span>
                        <motion.p
                          initial={{ scale: 0.75, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.14, duration: 0.36, ease: MOTION_EASE }}
                          className="text-4xl font-display font-extrabold font-mono tabular-nums text-cyan-300 tracking-tight"
                        >
                          OPD-014
                        </motion.p>
                        <p className="text-[11px] text-white font-semibold">City Care Hospital · General OPD</p>
                        <p className="text-[10px] font-mono text-slate-300">Assigned: Counter 02</p>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 6: QR Code Appears on Token Card with Verification Scan Beam */}
                  {step === 6 && (
                    <motion.div
                      key="screen-6"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.34, ease: MOTION_EASE }}
                      className="space-y-2 text-center py-0.5"
                    >
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[10px] font-mono text-cyan-300 uppercase font-bold">Signed QR Pass</span>
                        <span className="font-mono text-xs font-extrabold text-white">OPD-014</span>
                      </div>
                      <motion.div
                        initial={{ scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.38, ease: MOTION_EASE }}
                        className="relative mx-auto w-28 h-28 rounded-xl bg-[#F2F6FF] p-2.5 shadow-[0_0_28px_rgba(0,217,255,0.42)] overflow-hidden"
                      >
                        <svg viewBox="0 0 13 13" className="w-full h-full" aria-hidden="true">
                          {QR_MATRIX.map((row, r) =>
                            row.map((cell, c) =>
                              cell ? <rect key={`${r}-${c}`} x={c} y={r} width="0.92" height="0.92" fill="#070B18" /> : null
                            )
                          )}
                        </svg>
                        {/* Active Cyan Scan Sweep */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-transparent via-[#00D9FF]/60 to-transparent ql-scan-sweep"
                        />
                      </motion.div>
                      <p className="text-[10px] font-mono text-emerald-300 font-semibold">
                        HMAC-SHA256 Verified · Ready to Scan
                      </p>
                    </motion.div>
                  )}

                  {/* Step 7: Estimated Waiting Time Appears */}
                  {step === 7 && (
                    <motion.div
                      key="screen-7"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.3, ease: MOTION_EASE }}
                      className="space-y-3 py-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-cyan-300 uppercase font-semibold">
                          Live Wait Estimate
                        </span>
                        <span className="font-mono text-xs font-bold text-white tabular-nums">OPD-014</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.1, duration: 0.3 }}
                          className="rounded-xl bg-[#070B18] border border-cyan-400/45 p-2.5 text-center"
                        >
                          <p className="text-[10px] text-slate-400">Est. Wait Time</p>
                          <p className="text-2xl font-mono font-extrabold text-cyan-300 tabular-nums mt-0.5">12m</p>
                        </motion.div>
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.2, duration: 0.3 }}
                          className="rounded-xl bg-[#070B18] border border-blue-400/30 p-2.5 text-center"
                        >
                          <p className="text-[10px] text-slate-400">Ahead of You</p>
                          <p className="text-2xl font-mono font-extrabold text-white tabular-nums mt-0.5">3</p>
                        </motion.div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                          <motion.div
                            initial={{ width: '25%' }}
                            animate={{ width: '78%' }}
                            transition={{ duration: 1.5, ease: MOTION_EASE }}
                            className="h-full rounded-full bg-gradient-to-r from-[#246BFD] via-[#00D9FF] to-[#F2F6FF]"
                          />
                        </div>
                        <p className="text-[10px] text-slate-300 flex justify-between font-mono tabular-nums">
                          <span>Now Serving: OPD-011</span>
                          <span className="text-cyan-300">Live Sync</span>
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 8: Notification Appears — "Your turn is approaching" */}
                  {step === 8 && (
                    <motion.div
                      key="screen-8"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-3 py-1"
                    >
                      <motion.div
                        initial={{ y: -32, opacity: 0, scale: 0.94 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        transition={{ duration: 0.42, ease: MOTION_EASE }}
                        className="rounded-xl bg-gradient-to-r from-[#246BFD]/45 to-[#00D9FF]/25 border border-cyan-300/85 p-3 shadow-[0_10px_28px_rgba(0,217,255,0.38)]"
                      >
                        <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                          <motion.span
                            animate={{ rotate: [0, -14, 14, -10, 10, 0] }}
                            transition={{ duration: 0.7, delay: 0.25 }}
                          >
                            <BellRing className="w-4 h-4 text-cyan-200 shrink-0" aria-hidden="true" />
                          </motion.span>
                          <span>Your turn is approaching</span>
                        </div>
                        <p className="text-[11px] text-slate-100 mt-1">
                          Token <strong className="font-mono text-cyan-200">OPD-014</strong> is up next at Counter 02. Please head over now!
                        </p>
                      </motion.div>
                      <div className="rounded-xl bg-[#070B18] border border-emerald-400/35 p-2.5 flex items-center justify-between text-[11px]">
                        <span className="text-slate-300">Live Status</span>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums">#1 · Up Next (~3m)</span>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 9: Grand Finale — "Skip the Line. Book from Anywhere." */}
                  {step === 9 && (
                    <motion.div
                      key="screen-9"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.4, ease: MOTION_EASE }}
                      className="flex-1 flex flex-col items-center justify-center text-center py-3 space-y-2.5"
                    >
                      <motion.div
                        initial={{ scale: 0.5, rotate: -12 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ duration: 0.45, ease: MOTION_EASE }}
                        className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400/30 to-cyan-400/30 border border-cyan-300/75 flex items-center justify-center shadow-[0_0_28px_rgba(0,217,255,0.45)]"
                      >
                        <CheckCircle2 className="w-6 h-6 text-emerald-300" aria-hidden="true" />
                      </motion.div>
                      <div className="px-1">
                        <p className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-wider">
                          Served Immediately · Counter 02
                        </p>
                        <p className="text-base font-display font-extrabold text-white mt-1 leading-snug">
                          Skip the Line. Book from Anywhere.
                        </p>
                        <p className="text-[11px] text-slate-300 mt-1">
                          SmartQueue saves hours of waiting.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bottom Caption Bar */}
        <div className="border-t border-blue-400/15 bg-[#0B1225]/92 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentBeat.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: MOTION_EASE }}
              className="min-w-0"
            >
              <p className="text-xs sm:text-sm font-display font-bold text-white truncate">{currentBeat.title}</p>
              <p className="text-xs text-slate-300 line-clamp-1">{currentBeat.caption}</p>
            </motion.div>
          </AnimatePresence>
          <span className="text-[11px] font-mono text-cyan-300 tabular-nums shrink-0">
            {String(step).padStart(2, '0')} / {String(STORY_BEATS.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Interactive 9-Step Selector */}
      <div className="relative z-10 mt-3 grid grid-cols-3 sm:grid-cols-9 gap-1.5" role="tablist" aria-label="Booking story steps">
        {STORY_BEATS.map((beat, idx) => {
          const active = idx === stepIndex;
          const completed = idx < stepIndex;
          return (
            <button
              key={beat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStepIndex(idx);
                setIsPlaying(true);
              }}
              className={`px-1 py-2 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                active
                  ? 'bg-gradient-to-b from-[#246BFD]/40 to-[#00D9FF]/20 border-cyan-300/85 text-white shadow-[0_4px_16px_rgba(0,217,255,0.34)] -translate-y-0.5'
                  : completed
                    ? 'bg-[#0B1225]/85 border-cyan-400/30 text-cyan-200 hover:border-cyan-300/65'
                    : 'bg-[#0B1225]/55 border-[#F2F6FF]/12 text-slate-400 hover:border-cyan-400/40 hover:text-white'
              }`}
            >
              <span className={active ? 'text-cyan-300' : ''}>{beat.icon}</span>
              <span className="text-[9.5px] font-semibold leading-none truncate max-w-full">{beat.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Compact continuous looping preview strip for the Login-first entry screen so visitors
 * immediately see SmartQueue's live digital-token journey right on the first screen.
 */
export const LoginLivePreviewStrip: React.FC = () => {
  const { accessibility } = useApp();
  const [idx, setIdx] = useState(0);

  const slides = [
    { badge: '01 · Book from Home', title: 'Select City Care Hospital → General OPD', meta: 'No physical standing line' },
    { badge: '02 · Instant QR Pass', title: 'Token OPD-014 + Signed QR Code Issued', meta: 'Counter 02 · Est. 12 min' },
    { badge: '03 · Turn Alert', title: 'Notification: "Your turn is approaching"', meta: 'Skip the Line. Book from Anywhere.' },
  ];

  useEffect(() => {
    if (accessibility.reducedMotion) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % slides.length), 2800);
    return () => window.clearInterval(t);
  }, [accessibility.reducedMotion, slides.length]);

  const active = slides[idx];

  return (
    <div className="ql-glass rounded-2xl p-4 border border-cyan-400/35 overflow-hidden relative ql-hover-lift">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
          <span className="w-2 h-2 rounded-full bg-[#00D9FF] shadow-[0_0_8px_#00D9FF]" />
          Live SmartQueue Flow
        </span>
        <div className="flex items-center gap-1">
          {slides.map((s, i) => (
            <span
              key={s.badge}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === idx ? 'w-5 bg-[#00D9FF]' : 'w-1.5 bg-slate-600'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="min-h-[48px] flex items-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.badge}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: MOTION_EASE }}
          >
            <p className="text-[11px] font-mono text-cyan-300">{active.badge}</p>
            <p className="text-sm font-display font-bold text-white mt-0.5">{active.title}</p>
            <p className="text-xs text-slate-300 mt-0.5">{active.meta}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
