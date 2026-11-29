import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Maximize2,
  Megaphone,
  Minimize2,
  Monitor,
  PauseCircle,
  RefreshCw,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { AnimatedMetricValue, MOTION_EASE } from '../components/MotionPrimitives.tsx';
import { Navbar } from '../components/Navbar.tsx';
import { SkeletonDashboard } from '../components/UiPolish.tsx';
import { apiFetch, connectQueueSocket } from '../lib/api.ts';
import type { LiveBoardData } from '../shared/types.ts';

export const LiveBoardPage: React.FC = () => {
  const { branchId } = useParams<{ branchId: string }>();
  const navigate = useNavigate();

  const [board, setBoard] = useState<LiveBoardData | null>(null);
  const [allBoards, setAllBoards] = useState<LiveBoardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nowClock, setNowClock] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioCallsEnabled, setAudioCallsEnabled] = useState(false);
  const [calledPulseKeys, setCalledPulseKeys] = useState<Record<string, number>>({});
  const prevServingRef = useRef<Record<string, string | null>>({});

  const loadBoard = useCallback(async (id: string) => {
    try {
      const data = await apiFetch<LiveBoardData>(`/api/live-board/${encodeURIComponent(id)}`);
      setBoard(data);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load live queue display.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void apiFetch<{ boards: LiveBoardData[] }>('/api/live-boards')
      .then((res) => {
        const list = res.boards || [];
        setAllBoards(list);
        if (!branchId && list.length === 0) {
          setLoading(false);
        }
      })
      .catch(() => {
        if (!branchId) setLoading(false);
      });
  }, [branchId]);

  useEffect(() => {
    const id = branchId || allBoards[0]?.branch.id;
    if (!id) return;
    setLoading(true);
    void loadBoard(id);

    const disconnect = connectQueueSocket({ branchId: id }, (ev) => {
      if (ev.event === 'queue:updated' && ev.payload) {
        setBoard(ev.payload as LiveBoardData);
      }
    });

    const poll = window.setInterval(() => {
      void loadBoard(id);
    }, 10_000);

    return () => {
      disconnect();
      window.clearInterval(poll);
    };
  }, [branchId, allBoards.length, loadBoard]);

  useEffect(() => {
    const t = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Detect real token calls from WebSocket/API updates to highlight newly called counters & optionally speak TTS
  useEffect(() => {
    if (!board) return;
    const prev = prevServingRef.current;
    const next: Record<string, string | null> = {};
    const newlyCalled: string[] = [];

    for (const ctr of board.counters) {
      next[ctr.id] = ctr.nowServingToken;
      const changedToNewToken =
        Boolean(ctr.nowServingToken) &&
        prev[ctr.id] !== undefined &&
        prev[ctr.id] !== ctr.nowServingToken;

      if (changedToNewToken) {
        newlyCalled.push(ctr.id);
        if (
          audioCallsEnabled &&
          ctr.nowServingToken &&
          typeof window !== 'undefined' &&
          'speechSynthesis' in window
        ) {
          try {
            const utter = new SpeechSynthesisUtterance(
              `Token ${ctr.nowServingToken.split('').join(' ')}, please proceed to ${ctr.name}.`
            );
            utter.lang = 'en-IN';
            utter.rate = 0.92;
            window.speechSynthesis.speak(utter);
          } catch {
            // ignore
          }
        }
      }
    }
    prevServingRef.current = next;

    if (newlyCalled.length > 0) {
      const stamp = Date.now();
      setCalledPulseKeys((curr) => {
        const updated = { ...curr };
        for (const id of newlyCalled) updated[id] = stamp;
        return updated;
      });
    }
  }, [board, audioCallsEnabled]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside some embedded previews
    }
  };

  const activeBranchId = board?.branch.id || branchId || allBoards[0]?.branch.id;

  return (
    <div className="min-h-screen bg-[#070B18] text-white flex flex-col ql-grid-bg">
      {/* Consistent Global Navigation Bar (hidden only when in TV Full-Screen mode) */}
      {!isFullscreen && <Navbar />}

      {/* Live Reception Board Control Toolbar */}
      <section className="border-b border-blue-400/20 bg-[#0B1225]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-cyan-300 font-mono font-semibold tracking-wide">
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              SmartQueue Live Reception TV Display
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-display font-bold truncate text-white">
              {board ? `${board.organisation.name} — ${board.branch.name}` : 'Live Queue Display'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 sm:gap-3 w-full sm:w-auto">
            {allBoards.length > 1 && !isFullscreen && (
              <select
                aria-label="Switch branch live board"
                value={activeBranchId || ''}
                onChange={(e) => navigate(`/live-board/${e.target.value}`)}
                className="w-full sm:w-auto max-w-full sm:max-w-[260px] truncate px-3 py-2 rounded-lg ql-input text-xs font-medium"
              >
                {allBoards.map((b) => (
                  <option key={b.branch.id} value={b.branch.id}>
                    {b.organisation.name} · {b.branch.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setAudioCallsEnabled((v) => !v)}
              aria-pressed={audioCallsEnabled}
              title="Toggle voice call announcements when tokens advance"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                audioCallsEnabled ? 'ql-neon-btn' : 'ql-btn-secondary'
              }`}
            >
              {audioCallsEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              )}
              <span>{audioCallsEnabled ? 'Voice Calls On' : 'Voice Calls'}</span>
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? 'Exit TV full-screen mode' : 'Enter TV full-screen display mode'}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              )}
              <span>{isFullscreen ? 'Exit TV Mode' : 'TV Full-Screen'}</span>
            </button>
            <div className="text-right font-mono tabular-nums ml-auto sm:ml-1">
              <p className="text-base sm:text-xl font-bold text-cyan-300">
                {nowClock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
              <p className="text-xs text-slate-400">{nowClock.toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
        {loading && !board ? (
          <SkeletonDashboard cards={3} />
        ) : error ? (
          <div className="ql-glass rounded-2xl border-rose-400/35 p-6 text-center">
            <p className="text-rose-200 font-medium">{error}</p>
            <button
              type="button"
              onClick={() => activeBranchId && void loadBoard(activeBranchId)}
              className="mt-4 ql-neon-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : board ? (
          <div className="space-y-8">
            {/* Announcement / Pause Notice */}
            <AnimatePresence initial={false}>
              {board.branch.queuePaused && (
                <motion.div
                  key="queue-paused"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                  className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-5 py-4 flex items-center gap-3 text-amber-200"
                >
                  <PauseCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm font-medium">
                    Queue calling is temporarily paused at this branch. Active tokens retain their order.
                  </p>
                </motion.div>
              )}

              {board.branch.announcement && (
                <motion.div
                  key={`announcement-${board.branch.announcement}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                  className="rounded-2xl bg-blue-500/15 border border-cyan-400/30 px-5 py-4 flex items-center gap-3"
                >
                  <Megaphone className="w-5 h-5 text-cyan-300 shrink-0" aria-hidden="true" />
                  <p className="text-sm sm:text-base text-cyan-100">{board.branch.announcement}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Counters Grid: NOW SERVING */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
                  Now Serving by Counter
                </h2>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    {board.branch.locality}, {board.branch.city}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-cyan-200">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    <AnimatedMetricValue value={board.waitingTotal} /> waiting
                  </span>
                  {typeof board.estimatedWaitMinutes === 'number' && (
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-white">
                      <Clock className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                      Est. Wait ~<AnimatedMetricValue value={board.estimatedWaitMinutes} /> min
                    </span>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {board.counters.map((ctr, idx) => {
                  const pulseKey = calledPulseKeys[ctr.id];
                  return (
                    <motion.div
                      key={`${ctr.id}-${pulseKey ?? 'base'}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: pulseKey ? 0 : idx * 0.04, ease: MOTION_EASE }}
                      className={`rounded-2xl border p-6 flex flex-col justify-between min-h-[192px] transition-colors duration-300 ${
                        ctr.nowServingToken
                          ? 'bg-gradient-to-br from-[#246BFD]/90 via-[#1D4ED8]/85 to-[#3B2680]/80 border-cyan-300/60 text-white shadow-[0_0_32px_rgba(36,107,253,0.4)]'
                          : 'ql-glass text-slate-200'
                      } ${pulseKey ? 'ql-token-called' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{ctr.name}</span>
                        <AnimatedMetricValue
                          value={ctr.status}
                          className={`text-xs font-mono font-semibold uppercase tracking-wider ${
                            ctr.status === 'active'
                              ? ctr.nowServingToken
                                ? 'text-cyan-200'
                                : 'text-emerald-300'
                              : 'text-amber-300'
                          }`}
                        />
                      </div>

                      <div className="my-5">
                        <p className="text-xs uppercase tracking-widest opacity-80">Now Serving</p>
                        <div className="mt-1 text-5xl sm:text-6xl font-display font-extrabold font-mono tabular-nums tracking-tight">
                          <AnimatedMetricValue value={ctr.nowServingToken || '—'} />
                        </div>
                      </div>

                      <p className="text-xs opacity-90 truncate">
                        {ctr.nowServingService || 'Ready for next token call'}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </section>

            {/* Up Next + Recently Completed */}
            <div className="grid lg:grid-cols-3 gap-6">
              <section className="lg:col-span-2 ql-glass rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <h2 className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
                    Next Tokens &amp; Estimated Wait
                  </h2>
                  {!isFullscreen && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/customer/book?branchId=${board.branch.id}`}
                        className="ql-neon-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
                      >
                        Book Token Here
                      </Link>
                      <Link
                        to={`/kiosk/${board.branch.id}`}
                        className="ql-btn-tertiary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                      >
                        Open Walk-in Kiosk &rarr;
                      </Link>
                    </div>
                  )}
                </div>

                {board.nextTokens.length === 0 ? (
                  <p className="text-sm text-slate-400 py-8 text-center">
                    No tokens are currently waiting in queue.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <AnimatePresence initial={false}>
                      {board.nextTokens.map((tok, idx) => (
                        <motion.div
                          key={tok.tokenNumber}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ duration: 0.26, ease: MOTION_EASE }}
                          className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors hover:border-cyan-400/40"
                        >
                          <div className="min-w-0">
                            <p className="text-xs text-cyan-300/80 font-mono tabular-nums">#{idx + 1} Up Next</p>
                            <p className="text-2xl font-display font-bold font-mono tabular-nums text-white mt-0.5">
                              {tok.tokenNumber}
                            </p>
                            <p className="text-xs text-slate-300 truncate mt-0.5">{tok.serviceName}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-semibold text-slate-200">{tok.counterName}</p>
                            {typeof tok.estimatedWaitMinutes === 'number' && (
                              <p className="text-xs font-mono tabular-nums text-cyan-300 mt-0.5">
                                ~<AnimatedMetricValue value={tok.estimatedWaitMinutes} /> min
                              </p>
                            )}
                            {tok.isSeniorPriority && (
                              <p className="text-[11px] font-semibold text-amber-300 mt-0.5">Senior Priority</p>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </section>

              {/* Recently Completed Tokens (Zero PII) */}
              <section className="ql-glass rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <h2 className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-300 mb-4 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Recently Completed
                  </h2>
                  {!board.recentlyCompleted || board.recentlyCompleted.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">
                      Completed tokens will appear here automatically as counters finish visits.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      <AnimatePresence initial={false}>
                        {board.recentlyCompleted.map((item) => (
                          <motion.div
                            key={`${item.tokenNumber}-${item.completedAt}`}
                            layout
                            initial={{ opacity: 0, x: 12 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.26, ease: MOTION_EASE }}
                            className="rounded-xl bg-[#0B1225]/80 border border-emerald-400/20 px-3.5 py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-base font-bold tabular-nums text-emerald-300">
                                {item.tokenNumber}
                              </p>
                              <p className="text-[11px] text-slate-300 truncate">
                                {item.serviceName} · {item.counterName}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                              {new Date(item.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-blue-400/15 space-y-1 text-[11px] text-slate-400">
                  <div className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    Auto-syncing live · {new Date(board.updatedAt).toLocaleTimeString()}
                  </div>
                  <p>Privacy notice: Only token numbers and counter assignments are shown publicly.</p>
                </div>
              </section>
            </div>
          </div>
        ) : (
          <div className="ql-glass rounded-2xl p-10 text-center space-y-3">
            <Monitor className="w-10 h-10 text-cyan-300/70 mx-auto" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-white">No Live Boards Available Right Now</h2>
            <p className="text-sm text-slate-300 max-w-md mx-auto">
              Approved organisations with active queues will appear here automatically.
            </p>
            <Link to="/organisations" className="ql-neon-btn inline-flex px-4 py-2 rounded-lg text-sm font-semibold">
              Explore Organisations
            </Link>
          </div>
        )}
      </main>

      {!isFullscreen && <Footer />}
    </div>
  );
};
