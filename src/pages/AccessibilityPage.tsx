import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  Eye,
  Globe,
  Mic,
  MicOff,
  Sliders,
  Sparkles,
  Type,
  Volume2,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { useApp } from '../context/AppContext.tsx';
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

export const AccessibilityPage: React.FC = () => {
  const { accessibility, updateAccessibility, language, setLanguage, user } = useApp();
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const handleTestVoice = () => {
    setVoiceError('');
    if (!speechSupported) {
      setVoiceError('Browser speech recognition is not supported on this device. You can type directly in the Booking page.');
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
        const text = ev.results?.[0]?.[0]?.transcript ?? '';
        setVoiceTranscript(text);
        setListening(false);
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
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
              Inclusive Queue Experience
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
              Accessibility, Easy Access Mode &amp; Multilingual Controls
            </h1>
            <p className="mt-4 text-base text-slate-300 max-w-2xl leading-relaxed">
              SmartQueue is built for every citizen — including senior citizens, first-time digital visitors, and
              caregivers booking on behalf of family members. Adjust display, language, and voice settings below; your
              preferences apply immediately across the entire application.
            </p>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          {/* Display & Reading Controls */}
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <Sliders className="w-5 h-5 text-cyan-300" />
              <h2 className="text-xl font-display font-bold text-white">Display &amp; Reading Modes</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              {[
                {
                  key: 'easyAccessMode' as const,
                  title: 'Easy Access Mode',
                  icon: <Accessibility className="w-5 h-5 text-cyan-300" />,
                  desc: 'Enlarges interactive buttons, increases spacing around form controls, and simplifies visual density for comfortable touch and mouse navigation.',
                  checked: accessibility.easyAccessMode,
                },
                {
                  key: 'largeText' as const,
                  title: 'Large Text',
                  icon: <Type className="w-5 h-5 text-cyan-300" />,
                  desc: 'Scales root typography up for easier reading of token numbers, counter instructions, and document checklists.',
                  checked: accessibility.largeText,
                },
                {
                  key: 'highContrast' as const,
                  title: 'High Contrast',
                  icon: <Eye className="w-5 h-5 text-cyan-300" />,
                  desc: 'Boosts text-to-background contrast and reinforces borders and keyboard focus outlines across cards and inputs.',
                  checked: accessibility.highContrast,
                },
                {
                  key: 'reducedMotion' as const,
                  title: 'Reduced Motion',
                  icon: <Sparkles className="w-5 h-5 text-violet-300" />,
                  desc: 'Disables non-essential 3D motion and transitions for comfortable, distraction-free viewing.',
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
                        onClick={() => updateAccessibility({ [mode.key]: !mode.checked })}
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
                Multilingual Interface (12 Languages)
              </h2>
            </div>
            <p className="text-sm text-slate-300 mb-5">
              Select your preferred language. Urdu automatically switches page layout to right-to-left (RTL).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(lang.code)}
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

          {/* Voice Booking Check */}
          <div className="pt-4 border-t border-blue-400/15 grid md:grid-cols-2 gap-8 items-start">
            <div className="ql-glass rounded-2xl p-6">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-5 h-5 text-cyan-300" />
                <h2 className="text-lg font-display font-bold text-white">Voice-Assisted Booking Check</h2>
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Speak naturally (for example: &ldquo;Book a hospital OPD token in Bhopal tomorrow morning for a senior
                citizen&rdquo;). SmartQueue extracts your intent and always asks you to review and confirm before any
                token is created.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleTestVoice}
                  disabled={listening}
                  className="ql-neon-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                >
                  {listening ? <MicOff className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                  {listening ? 'Listening...' : 'Test Microphone Recognition'}
                </button>
                <Link
                  to={user ? '/customer/book?voice=1' : '/login'}
                  className="ql-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
                >
                  Open Voice Booking
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {!speechSupported && (
                <p className="mt-3 text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-lg p-3">
                  Your current browser does not expose the Web Speech API. You can still type natural-language booking
                  requests inside the Voice Booking helper on the Book Token page.
                </p>
              )}
              {voiceError && (
                <p className="mt-3 text-xs text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg p-3">{voiceError}</p>
              )}
              {voiceTranscript && (
                <div className="mt-3 rounded-lg bg-[#0B1225] border border-cyan-400/30 p-3">
                  <p className="text-xs font-medium text-cyan-300">Captured Speech</p>
                  <p className="text-sm text-white mt-1 font-medium">&ldquo;{voiceTranscript}&rdquo;</p>
                </div>
              )}
            </div>

            <div className="ql-pearl-glass rounded-2xl p-6">
              <h2 className="text-lg font-display font-bold text-[#0B1225]">
                Simple 3-Step Guide for Senior Citizens &amp; Caregivers
              </h2>
              <ol className="mt-4 space-y-3.5 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#246BFD] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1225]">1. Choose Location &amp; Place:</strong> Pick your State, District,
                    City, and Hospital, Bank, or Civic Office.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#246BFD] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1225]">2. Tick Senior Priority or Family Member:</strong> Caregivers can
                    save a parent or senior profile and book on their behalf with fair priority interleaving.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#246BFD] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1225]">3. Arrive When Called:</strong> Watch your large-print live token
                    tracker and show the QR code at reception — no standing in long queues.
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
