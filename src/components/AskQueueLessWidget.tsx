import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Loader2, Mic, MicOff, Send, Trash2, Volume2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { getLanguageDef } from '../shared/i18n.ts';
import { AiAssistantOrb } from './FuturisticVisuals.tsx';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: { label: string; path: string }[];
}

export const AskQueueLessWidget: React.FC = () => {
  const { language, t, accessibility, speak } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Hide floating widget on self-service touch kiosks or when Live Board is in TV full-screen mode
  const isFullscreenDisplay =
    location.pathname.startsWith('/kiosk/') ||
    (isNativeFullscreen && (location.pathname === '/live-board' || location.pathname.startsWith('/live-board/')));

  const suggestedQuestions = useMemo(() => {
    const p = location.pathname;
    if (p.includes('/book')) {
      return [
        'Suggest a less crowded time slot right now',
        'What required documents should I carry?',
        'Explain the token booking steps',
      ];
    }
    if (p.includes('/customer/')) {
      return [
        'Check my live queue status and wait time',
        'Suggest a less crowded slot for my next visit',
        'What documents do I need for OPD or KYC?',
      ];
    }
    if (p.includes('/register-organisation')) {
      return [
        'What details are required to register?',
        'When does my organisation become bookable?',
        'How do multi-branch queues work?',
      ];
    }
    return [
      'Check my live queue status',
      'Suggest a less crowded time slot right now',
      'Help me find a hospital or bank service',
      'What required documents do I need?',
    ];
  }, [location.pathname]);

  if (isFullscreenDisplay) return null;

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speakText = (text: string) => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = getLanguageDef(language).speechLocale || 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    setInput('');

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await apiFetch<{
        reply: string;
        suggestedActions: { label: string; path: string }[];
      }>('/api/ai/assistant', {
        method: 'POST',
        body: {
          message: text,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          currentPath: location.pathname,
          language,
        },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          actions: res.suggestedActions,
        },
      ]);
      if (accessibility.ttsEnabled) {
        speak(res.reply);
      }
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Unable to reach the assistant right now. You can use the top navigation menu to explore organisations or book a token directly.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!SpeechRec) return;

    const recognition = new SpeechRec();
    recognition.lang = getLanguageDef(language).speechLocale || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(transcript);
        void sendMessage(transcript);
      }
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Ask SmartQueue Assistant"
            className="mb-3 w-[calc(100vw-2rem)] sm:w-96 max-h-[75dvh] flex flex-col ql-glass-strong rounded-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0B142C] via-[#101D3D] to-[#16193B] border-b border-blue-400/20 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AiAssistantOrb size="sm" />
                <div>
                  <h2 className="text-sm font-bold font-display">{t('common.askQueueLess')}</h2>
                  <p className="text-[11px] text-cyan-300/85">Context-aware SmartQueue guide</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    aria-label="Clear conversation"
                    title="Clear conversation"
                    className="ql-icon-btn"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Assistant"
                  title="Close Assistant (Esc)"
                  className="ql-icon-btn"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#070B18]/70 min-h-[220px]">
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Ask how to discover organisations by region, book a digital QR token, track live queues, or enable Easy Access Mode.
                  </p>
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-cyan-300/85">Suggested for this page</p>
                    {suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="ql-btn-secondary w-full text-left text-xs px-3 py-2.5 rounded-xl flex items-center justify-between gap-2"
                      >
                        <span>{q}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-[#246BFD] to-[#1D4ED8] text-[#F2F6FF] shadow-[0_4px_16px_rgba(36,107,253,0.35)]'
                          : 'ql-pearl-glass text-[#0B1225]'
                      }`}
                    >
                      <p>{msg.text}</p>
                      {msg.role === 'assistant' && ttsSupported && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.text)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:text-[#246BFD]"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Read aloud
                        </button>
                      )}
                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-[#246BFD]/18 flex flex-wrap gap-2">
                          {msg.actions.map((act) => (
                            <button
                              key={act.path + act.label}
                              type="button"
                              onClick={() => {
                                navigate(act.path);
                                setOpen(false);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#246BFD] hover:underline"
                            >
                              {act.label}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
              {loading && (
                <div className="text-xs text-cyan-300/80 px-2">Thinking…</div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="p-3 bg-[#0B1225]/95 border-t border-blue-400/15 flex items-center gap-2"
            >
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  aria-label={listening ? 'Stop voice input' : 'Voice input'}
                  title={listening ? 'Listening...' : 'Speak your question'}
                  className={`ql-icon-btn ${
                    listening
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                      : 'bg-slate-900/70 border-blue-400/25'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
                </button>
              )}
              <input
                type="text"
                aria-label="Ask SmartQueue Assistant"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about tokens, regions, queues..."
                className="flex-1 text-sm px-3 py-2 ql-input rounded-lg"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                title="Send message"
                className="ql-neon-btn inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 rounded-lg"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Futuristic AI Orb Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Ask SmartQueue Assistant' : t('common.askQueueLess')}
        aria-expanded={open}
        title={open ? 'Close Assistant' : t('common.askQueueLess')}
        className="ml-auto flex items-center gap-2.5 p-2 sm:pl-2.5 sm:pr-4 rounded-full bg-[#0B142C]/94 backdrop-blur-xl border border-[#F2F6FF]/35 text-[#F2F6FF] text-sm font-semibold shadow-[inset_0_1px_0_rgba(242,246,255,0.22),0_0_26px_rgba(36,107,253,0.46)] hover:border-cyan-300/80 hover:shadow-[0_0_32px_rgba(0,217,255,0.55)] hover:-translate-y-0.5 active:scale-95 transition-all"
      >
        <AiAssistantOrb size="sm" />
        <span className="hidden sm:inline">{t('common.askQueueLess')}</span>
      </button>
    </div>
  );
};
