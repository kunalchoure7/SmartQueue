import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  Eye,
  Globe,
  Keyboard,
  Mic,
  MicOff,
  Sliders,
  Sparkles,
  Square,
  Type,
  Volume2,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { ScrollReveal, StaggerGroup, StaggerItem } from '../components/MotionPrimitives.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { useApp, type FontScale } from '../context/AppContext.tsx';
import { getLanguageDef, SUPPORTED_LANGUAGES } from '../shared/i18n.ts';

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const SHORTCUTS = [
  { keys: 'Alt + H', action: 'Go to Home page' },
  { keys: 'Alt + B', action: 'Open Book a Digital Token' },
  { keys: 'Alt + D', action: 'Open your Role Dashboard' },
  { keys: 'Alt + O', action: 'Explore Organisations directory' },
  { keys: 'Alt + N', action: 'Open Notifications Centre' },
  { keys: 'Alt + L', action: 'Open Live Reception TV Board' },
  { keys: 'Alt + A', action: 'Open Accessibility Controls' },
];

export const AccessibilityPage: React.FC = () => {
  const { accessibility, updateAccessibility, language, setLanguage, user, speak, stopSpeaking, announce, pushToast } =
    useApp();
  const navigate = useNavigate();

  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [voiceNavResult, setVoiceNavResult] = useState('');

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const startVoiceCommand = (mode: 'test' | 'navigate') => {
    setVoiceError('');
    setVoiceNavResult('');
    if (!speechSupported) {
      setVoiceError('Browser speech recognition is not supported on this device. Keyboard shortcuts and text booking remain fully available.');
      return;
    }
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (!Ctor) return;

    try {
      const rec = new Ctor();
      rec.lang = getLanguageDef(language).speechLocale || 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (ev) => {
        const text = (ev.results?.[0]?.[0]?.transcript ?? '').trim();
        setVoiceTranscript(text);
        setListening(false);
        if (mode === 'navigate' && text) {
          const lower = text.toLowerCase();
          let dest: string | null = null;
          let label = '';
          if (lower.includes('book') || lower.includes('token') || lower.includes('बुक')) {
            dest = user ? '/customer/book' : '/login?next=/customer/book';
            label = 'Book a Token';
          } else if (lower.includes('dashboard') || lower.includes('डैशबोर्ड')) {
            dest = user ? '/customer/dashboard' : '/login';
            label = 'Dashboard';
          } else if (lower.includes('organisation') || lower.includes('organization') || lower.includes('hospital') || lower.includes('bank') || lower.includes('संस्थान')) {
            dest = '/organisations';
            label = 'Explore Organisations';
          } else if (lower.includes('live') || lower.includes('board') || lower.includes('tv')) {
            dest = '/live-board';
            label = 'Live Reception Board';
          } else if (lower.includes('notification') || lower.includes('alert')) {
            dest = '/customer/notifications';
            label = 'Notifications';
          } else if (lower.includes('home') || lower.includes('होम')) {
            dest = '/';
            label = 'Home';
          }

          if (dest) {
            const msg = `Navigating to ${label}`;
            setVoiceNavResult(msg);
            announce(msg);
            if (accessibility.ttsEnabled) speak(msg);
            pushToast({ variant: 'info', title: 'Voice Navigation', message: msg });
            window.setTimeout(() => navigate(dest!), 450);
          } else {
            const fallbackMsg = `Heard "${text}". Try saying "Book token", "Open dashboard", "Explore organisations", "Notifications", or "Live board".`;
            setVoiceNavResult(fallbackMsg);
            if (accessibility.ttsEnabled) speak(fallbackMsg);
          }
        }
      };
      rec.onerror = (ev) => {
        setVoiceError(`Microphone recognition error: ${ev.error}. Ensure microphone permission is granted.`);
        setListening(false);
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setVoiceError('Unable to start browser voice recognition.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070B18] text-slate-100">
      <Navbar />

      <main className="flex-1 pb-24">
        <section className="border-b border-blue-400/15 bg-[#0B1225]/70 py-14 sm:py-16">
          <ScrollReveal className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Inclusive Queue Experience
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
              Accessibility, Voice Navigation, TTS &amp; 12 Languages
            </h1>
            <p className="mt-4 text-base text-slate-300 max-w-2xl leading-relaxed">
              SmartQueue is built for every citizen — including senior citizens, visually impaired visitors, and
              caregivers. Customize font scaling, high-contrast display, voice-guided navigation, text-to-speech,
              keyboard shortcuts, and native UI language immediately.
            </p>
            {ttsSupported && (
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      'Welcome to SmartQueue Accessibility. You can adjust text size up to 125 percent, enable high contrast mode, turn on text to speech for live queue alerts, navigate using voice commands or Alt keyboard shortcuts, and switch across 12 languages.'
                    )
                  }
                  className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
                >
                  <Volume2 className="w-4 h-4" />
                  Read Page Summary Aloud
                </button>
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop Audio
                </button>
              </div>
            )}
          </ScrollReveal>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          {/* Inclusion Highlights (moved from Homepage) */}
          <StaggerGroup className="grid sm:grid-cols-3 gap-4">
            <StaggerItem className="ql-pearl-glass rounded-2xl p-5">
              <Globe className="w-5 h-5 text-[#246BFD] mb-2.5" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-[#0B1225]">12 Regional Languages</h2>
              <p className="text-xs text-slate-700 mt-1">
                Hindi, Bengali, Marathi, Tamil, Telugu, Urdu (RTL), and more with instant interface updates.
              </p>
            </StaggerItem>
            <StaggerItem className="ql-pearl-glass rounded-2xl p-5">
              <Mic className="w-5 h-5 text-[#246BFD] mb-2.5" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-[#0B1225]">Voice-Assisted Booking</h2>
              <p className="text-xs text-slate-700 mt-1">
                Speak your city and service with manual confirmation before booking where speech recognition is supported.
              </p>
            </StaggerItem>
            <StaggerItem className="ql-pearl-glass rounded-2xl p-5">
              <Accessibility className="w-5 h-5 text-[#246BFD] mb-2.5" aria-hidden="true" />
              <h2 className="font-semibold text-sm text-[#0B1225]">Senior Citizen &amp; Caregiver Friendly</h2>
              <p className="text-xs text-slate-700 mt-1">
                Easy Access Mode, larger tap targets, high contrast, and family profile priority booking.
              </p>
            </StaggerItem>
          </StaggerGroup>

          {/* Adjustable Font Size Scale */}
          <ScrollReveal className="ql-glass rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Type className="w-5 h-5 text-cyan-300" />
                <div>
                  <h2 className="text-lg font-display font-bold text-white">Adjustable Font Size</h2>
                  <p className="text-xs text-slate-300">Scales typography cleanly across all dashboards and live trackers.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(
                  [
                    { id: 'normal', label: 'Normal (100%)' },
                    { id: 'large', label: 'Large (112%)' },
                    { id: 'xlarge', label: 'Extra Large (125%)' },
                  ] as { id: FontScale; label: string }[]
                ).map((opt) => {
                  const active = accessibility.fontScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        updateAccessibility({ fontScale: opt.id });
                        announce(`Font size set to ${opt.label}`);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                        active
                          ? 'ql-neon-btn border-cyan-300/70'
                          : 'ql-btn-secondary'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </ScrollReveal>

          {/* Display, Reading & Audio Modes */}
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <Sliders className="w-5 h-5 text-cyan-300" />
              <h2 className="text-xl font-display font-bold text-white">Display, Reading &amp; Audio Modes</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              {[
                {
                  key: 'easyAccessMode' as const,
                  title: 'Easy Access Mode',
                  icon: <Accessibility className="w-5 h-5 text-cyan-300" />,
                  desc: 'Enlarges interactive buttons and touch targets (46px+ height) and simplifies density for comfortable navigation.',
                  checked: accessibility.easyAccessMode,
                },
                {
                  key: 'ttsEnabled' as const,
                  title: 'Text-to-Speech Live Alerts',
                  icon: <Volume2 className="w-5 h-5 text-cyan-300" />,
                  desc: 'Automatically reads incoming queue notifications (3 customers ahead, counter assigned, delays) aloud in your chosen language.',
                  checked: accessibility.ttsEnabled,
                },
                {
                  key: 'highContrast' as const,
                  title: 'High Contrast Mode',
                  icon: <Eye className="w-5 h-5 text-cyan-300" />,
                  desc: 'Boosts text-to-background contrast and reinforces borders and keyboard focus outlines across cards and inputs.',
                  checked: accessibility.highContrast,
                },
                {
                  key: 'reducedMotion' as const,
                  title: 'Reduced Motion',
                  icon: <Sparkles className="w-5 h-5 text-violet-300" />,
                  desc: 'Disables non-essential 3D animations and page transitions for calm, distraction-free viewing.',
                  checked: accessibility.reducedMotion,
                },
              ].map((mode) => (
                <div key={mode.key} className="ql-glass rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {mode.icon}
                        <h3 className="font-semibold text-white">{mode.title}</h3>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={mode.checked}
                        aria-label={`${mode.title}: ${mode.checked ? 'On' : 'Off'}`}
                        onClick={() => {
                          const nextVal = !mode.checked;
                          updateAccessibility({ [mode.key]: nextVal });
                          announce(`${mode.title} turned ${nextVal ? 'on' : 'off'}`);
                        }}
                        className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 active:scale-[0.98] ${
                          mode.checked
                            ? 'border-cyan-400/60 bg-[#246BFD]/25 text-white shadow-[0_0_14px_rgba(36,107,253,0.28)]'
                            : 'border-[#F2F6FF]/22 bg-[#0B1225] text-slate-300 hover:border-cyan-400/45 hover:text-white'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                            mode.checked ? 'bg-[#246BFD]' : 'bg-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                              mode.checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
                            }`}
                          />
                        </span>
                        <span className="w-6 text-left">{mode.checked ? 'On' : 'Off'}</span>
                      </button>
                    </div>
                    <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{mode.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 12 Languages */}
          <div className="pt-4 border-t border-blue-400/15">
            <div className="flex items-center gap-2.5 mb-2">
              <Globe className="w-5 h-5 text-cyan-300" />
              <h2 className="text-xl font-display font-bold text-white">
                Multilingual Interface (12 Full Native Languages)
              </h2>
            </div>
            <p className="text-sm text-slate-300 mb-5">
              Select your preferred language. Every navigation label, booking flow, and voice locale updates immediately; Urdu automatically switches layout to right-to-left (RTL).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setLanguage(lang.code);
                      announce(`Language switched to ${lang.name}`);
                    }}
                    className={`p-4 rounded-xl border text-left transition-all active:scale-[0.985] ${
                      active
                        ? 'border-cyan-400/75 bg-[#246BFD]/22 text-white shadow-[0_0_20px_rgba(0,217,255,0.2)]'
                        : 'ql-card-interactive border-blue-400/20 bg-[#0B1225]/85 text-slate-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-base">{lang.nativeName}</p>
                      {active && <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {lang.name} {lang.dir === 'rtl' ? '· RTL' : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice-Guided Navigation & Keyboard Shortcuts */}
          <div className="pt-4 border-t border-blue-400/15 grid md:grid-cols-2 gap-8 items-start">
            <div className="ql-glass rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Mic className="w-5 h-5 text-cyan-300" />
                <h2 className="text-lg font-display font-bold text-white">Voice-Guided Navigation &amp; Booking</h2>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Speak a navigation command like &ldquo;Book token&rdquo;, &ldquo;Open dashboard&rdquo;, &ldquo;Explore
                organisations&rdquo;, &ldquo;Notifications&rdquo;, or &ldquo;Live board&rdquo; to move hands-free.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startVoiceCommand('navigate')}
                  disabled={listening}
                  className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                >
                  {listening ? <MicOff className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                  {listening ? 'Listening...' : 'Speak Navigation Command'}
                </button>
                <button
                  type="button"
                  onClick={() => startVoiceCommand('test')}
                  disabled={listening}
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap"
                >
                  Test Mic
                </button>
                <Link
                  to={user ? '/customer/book?voice=1' : '/login'}
                  className="ql-btn-tertiary inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap"
                >
                  Open Voice Booking
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {!speechSupported && (
                <p className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-lg p-3">
                  Your current browser does not expose the Web Speech API. Keyboard shortcuts and text-based smart
                  booking remain fully supported.
                </p>
              )}
              {voiceError && (
                <p className="text-xs text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg p-3">{voiceError}</p>
              )}
              {voiceTranscript && (
                <div className="rounded-lg bg-[#0B1225] border border-cyan-400/30 p-3">
                  <p className="text-xs font-medium text-cyan-300">Captured Speech</p>
                  <p className="text-sm text-white mt-1 font-medium">&ldquo;{voiceTranscript}&rdquo;</p>
                  {voiceNavResult && <p className="text-xs text-slate-300 mt-1">{voiceNavResult}</p>}
                </div>
              )}
            </div>

            <div className="ql-pearl-glass rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Keyboard className="w-5 h-5 text-[#246BFD]" />
                <h2 className="text-lg font-display font-bold text-[#0B1225]">
                  Keyboard Navigation Shortcuts
                </h2>
              </div>
              <p className="text-xs text-slate-700">
                Navigate anywhere in SmartQueue without a mouse. Use <kbd className="font-mono font-bold">Tab</kbd> for
                high-visibility focus rings and press <kbd className="font-mono font-bold">Skip to main content</kbd> at
                the top of any page.
              </p>
              <div className="divide-y divide-[#0B1225]/12 text-xs">
                {SHORTCUTS.map((sc) => (
                  <div key={sc.keys} className="py-2 flex items-center justify-between gap-3">
                    <span className="text-slate-800 font-medium">{sc.action}</span>
                    <kbd className="font-mono font-bold px-2 py-0.5 rounded-md bg-white border border-[#0B1225]/20 text-[#1D4ED8] shrink-0">
                      {sc.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
