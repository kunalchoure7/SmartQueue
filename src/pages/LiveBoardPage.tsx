import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Clock, Megaphone, Monitor, PauseCircle, RefreshCw, Users } from 'lucide-react';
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
      .then((res) => setAllBoards(res.boards || []))
      .catch(() => {});
  }, []);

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

  return (
    <div className="min-h-screen bg-[#070B18] text-white flex flex-col ql-grid-bg">
      {/* Reception Board Top Bar */}
      <header className="border-b border-blue-400/20 bg-[#060A17]/90 backdrop-blur-xl px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              title="Go back to previous page"
              onClick={() => {
                const idx = (window.history.state as { idx?: number } | null)?.idx;
                if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) {
                  navigate(-1);
                } else {
                  navigate('/organisations');
                }
              }}
              className="ql-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-300" />
              Back
            </button>
            <div className="h-5 w-px bg-blue-400/20" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-cyan-300 font-mono font-semibold uppercase tracking-wider">
                <Monitor className="w-3.5 h-3.5" />
                SmartQueue Live Reception Display
              </div>
              <h1 className="text-lg sm:text-2xl font-display font-bold truncate text-white">
                {board ? `${board.organisation.name} — ${board.branch.name}` : 'Live Queue Display'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4 w-full sm:w-auto">
            {allBoards.length > 1 && (
              <select
                aria-label="Switch branch live board"
                value={board?.branch.id || branchId || ''}
                onChange={(e) => navigate(`/live-board/${e.target.value}`)}
                className="w-full sm:w-auto max-w-full sm:max-w-[280px] truncate px-3 py-2 rounded-lg ql-input text-xs font-medium"
              >
                {allBoards.map((b) => (
                  <option key={b.branch.id} value={b.branch.id}>
                    {b.organisation.name} · {b.branch.name}
                  </option>
                ))}
              </select>
            )}
            <div className="text-right font-mono tabular-nums ml-auto sm:ml-0">
              <p className="text-base sm:text-xl font-bold text-cyan-300">
                {nowClock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
              <p className="text-xs text-slate-400">{nowClock.toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 pb-24">
        {loading && !board ? (
          <div className="py-24 text-center text-slate-400 text-sm">Loading live reception display...</div>
        ) : error ? (
          <div className="ql-glass rounded-2xl border-rose-400/35 p-6 text-center">
            <p className="text-rose-200 font-medium">{error}</p>
            <button
              type="button"
              onClick={() => branchId && void loadBoard(branchId)}
              className="mt-4 ql-neon-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : board ? (
          <div className="space-y-8">
            {/* Announcement / Pause Notice */}
            {board.branch.queuePaused && (
              <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 px-5 py-4 flex items-center gap-3 text-amber-200">
                <PauseCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm font-medium">
                  Queue calling is temporarily paused at this branch. Active tokens retain their order.
                </p>
              </div>
            )}

            {board.branch.announcement && (
              <div className="rounded-2xl bg-blue-500/15 border border-cyan-400/30 px-5 py-4 flex items-center gap-3">
                <Megaphone className="w-5 h-5 text-cyan-300 shrink-0" />
                <p className="text-sm sm:text-base text-cyan-100">{board.branch.announcement}</p>
              </div>
            )}

            {/* Counters Grid: NOW SERVING */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
                  Now Serving by Counter
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-300" />
                    {board.branch.locality}, {board.branch.city}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-cyan-200">
                    <Users className="w-3.5 h-3.5" />
                    {board.waitingTotal} waiting
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {board.counters.map((ctr) => (
                  <div
                    key={ctr.id}
                    className={`rounded-2xl border p-6 flex flex-col justify-between min-h-[188px] transition-all ${
                      ctr.nowServingToken
                        ? 'bg-gradient-to-br from-[#246BFD]/90 via-[#1D4ED8]/85 to-[#3B2680]/80 border-cyan-300/60 text-white shadow-[0_0_32px_rgba(36,107,253,0.4)]'
                        : 'ql-glass text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{ctr.name}</span>
                      <span
                        className={`text-xs font-mono font-semibold uppercase tracking-wider ${
                          ctr.status === 'active'
                            ? ctr.nowServingToken
                              ? 'text-cyan-200'
                              : 'text-emerald-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {ctr.status}
                      </span>
                    </div>

                    <div className="my-5">
                      <p className="text-xs uppercase tracking-widest opacity-80">Now Serving</p>
                      <p className="mt-1 text-4xl sm:text-5xl font-display font-extrabold font-mono tabular-nums tracking-tight">
                        {ctr.nowServingToken || '—'}
                      </p>
                    </div>

                    <p className="text-xs opacity-90 truncate">
                      {ctr.nowServingService || 'Ready for next token call'}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Up Next Queue (Zero PII — Token Numbers Only) */}
            <section className="ql-glass rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="text-xs font-mono font-semibold uppercase tracking-widest text-cyan-300">
                  Upcoming Tokens in Queue
                </h2>
                <Link
                  to={`/kiosk/${board.branch.id}`}
                  className="ql-btn-tertiary inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold"
                >
                  Open Walk-in Kiosk for this Branch →
                </Link>
              </div>

              {board.nextTokens.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">
                  No tokens are currently waiting in queue.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {board.nextTokens.map((tok, idx) => (
                    <div
                      key={tok.tokenNumber}
                      className="rounded-xl bg-[#0B1225]/90 border border-blue-400/20 px-4 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-cyan-300/80 font-mono tabular-nums">#{idx + 1} Up Next</p>
                        <p className="text-xl font-display font-bold font-mono tabular-nums text-white mt-0.5">
                          {tok.tokenNumber}
                        </p>
                        <p className="text-xs text-slate-300 truncate mt-0.5">{tok.serviceName}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-400">{tok.counterName}</p>
                        {tok.isSeniorPriority && (
                          <p className="text-[11px] font-semibold text-amber-300 mt-1">Senior Priority</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-blue-400/15 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-300" />
                  Last updated {new Date(board.updatedAt).toLocaleTimeString()}
                </span>
                <span>Privacy notice: Only token numbers and counters are displayed publicly.</span>
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
};
