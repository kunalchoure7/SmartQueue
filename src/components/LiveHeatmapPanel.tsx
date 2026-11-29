import React from 'react';
import { Activity, Clock, Flame, Monitor, Sparkles, Users } from 'lucide-react';
import type { BranchHeatmapData, HeatmapHourCell } from '../shared/types.ts';

interface LiveHeatmapPanelProps {
  heatmap: BranchHeatmapData;
  compact?: boolean;
  onSelectQuietHour?: (slotLabel: string) => void;
}

const CELL_STYLES: Record<
  HeatmapHourCell['trafficLevel'],
  { bg: string; border: string; bar: string; label: string; text: string }
> = {
  low: {
    bg: 'bg-emerald-500/12',
    border: 'border-emerald-400/35',
    bar: 'bg-emerald-400',
    label: 'Low',
    text: 'text-emerald-300',
  },
  medium: {
    bg: 'bg-amber-500/15',
    border: 'border-amber-400/45',
    bar: 'bg-amber-400',
    label: 'Medium',
    text: 'text-amber-300',
  },
  high: {
    bg: 'bg-rose-500/18',
    border: 'border-rose-400/55',
    bar: 'bg-rose-400',
    label: 'High',
    text: 'text-rose-300',
  },
};

export const LiveHeatmapPanel: React.FC<LiveHeatmapPanelProps> = ({
  heatmap,
  compact = false,
  onSelectQuietHour,
}) => {
  const maxTokens = Math.max(1, ...heatmap.hourlyCells.map((c) => c.tokenCount));

  return (
    <div className="ql-glass rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header + Legend */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#00D9FF]">
            <Flame className="w-4 h-4" />
            <span>Live Queue Activity Heatmap</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F2F6FF] mt-1">
            {heatmap.branchName} <span className="text-slate-400 font-normal text-sm">· {heatmap.city}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Computed from {heatmap.totalSamples} real queue booking(s) · Updated{' '}
            {new Date(heatmap.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        {/* Accessible Traffic Legend */}
        <div className="flex items-center gap-3 text-xs text-slate-300 bg-[#070B18]/75 border border-white/10 rounded-xl px-3 py-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" aria-hidden="true" />
            Low
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" aria-hidden="true" />
            Medium
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" aria-hidden="true" />
            High
          </span>
        </div>
      </div>

      {/* Live Load Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#070B18]/70 border border-white/10 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Load</span>
            <Users className="w-3.5 h-3.5 text-[#00D9FF]" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#F2F6FF] tabular-nums">
            {heatmap.currentLoad}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {heatmap.currentlyServingCount} currently being served
          </div>
        </div>

        <div className="rounded-xl bg-[#070B18]/70 border border-white/10 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Counters</span>
            <Monitor className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#F2F6FF] tabular-nums">
            {heatmap.activeCounters}/{heatmap.totalCounters}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Open service desks</div>
        </div>

        <div className="rounded-xl bg-[#070B18]/70 border border-white/10 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Est. Avg Wait</span>
            <Clock className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#F2F6FF] tabular-nums">
            {heatmap.avgWaitMinutes} <span className="text-sm font-normal text-slate-400">min</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 capitalize">
            Crowd: {heatmap.crowdLevel.replace('_', ' ')}
          </div>
        </div>

        <div className="rounded-xl bg-[#070B18]/70 border border-white/10 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Predicted Peak</span>
            <Activity className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="mt-1.5 font-mono text-sm font-bold text-[#F2F6FF] leading-snug">
            {heatmap.predictedPeakHours.length > 0 ? heatmap.predictedPeakHours[0] : 'Balanced Load'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {heatmap.predictedPeakHours.length > 1
              ? `Also busy: ${heatmap.predictedPeakHours[1]}`
              : 'No congestion spikes yet'}
          </div>
        </div>
      </div>

      {/* 12-Hour Visual Heatmap Grid */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Hourly Queue Intensity (08:00 – 19:00)
          </h4>
          <span className="text-[11px] text-slate-400">Tokens &amp; avg wait per hour</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
          {heatmap.hourlyCells.map((cell) => {
            const style = CELL_STYLES[cell.trafficLevel];
            const barHeight = cell.tokenCount === 0 ? 12 : Math.max(22, Math.round((cell.tokenCount / maxTokens) * 100));
            return (
              <div
                key={cell.hour}
                title={`${cell.label}: ${cell.tokenCount} tokens, avg wait ${cell.avgWaitMinutes}m (${style.label} traffic)`}
                className={`rounded-xl border p-2.5 flex flex-col justify-between ${style.bg} ${style.border}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-semibold text-[#F2F6FF] tabular-nums">
                    {cell.label}
                  </span>
                </div>

                <div className="my-2 h-12 flex items-end">
                  <div
                    className={`w-full rounded-sm transition-all duration-300 ${style.bar}`}
                    style={{ height: `${barHeight}%`, opacity: cell.tokenCount === 0 ? 0.25 : 0.9 }}
                  />
                </div>

                <div className="space-y-0.5">
                  <div className="font-mono text-xs font-bold text-[#F2F6FF] tabular-nums">
                    {cell.tokenCount} <span className="text-[10px] font-normal text-slate-300">tok</span>
                  </div>
                  <div className={`text-[10px] font-semibold ${style.text}`}>
                    {style.label} · {cell.avgWaitMinutes}m
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommended Quieter Slots */}
      {heatmap.recommendedQuietHours.length > 0 && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-emerald-200">
            <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              <strong className="text-white">Recommended quieter hours:</strong>{' '}
              {heatmap.recommendedQuietHours.join(' · ')}
            </span>
          </div>
          {onSelectQuietHour && (
            <div className="flex flex-wrap gap-2">
              {heatmap.recommendedQuietHours.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onSelectQuietHour(slot)}
                  className="ql-btn-secondary px-2.5 py-1 rounded-lg text-xs font-semibold"
                >
                  Use {slot}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Counter Activity Breakdown */}
      {!compact && heatmap.counterActivity.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2.5">
            Live Counter Activity &amp; Utilization
          </h4>
          <div className="grid sm:grid-cols-2 gap-3">
            {heatmap.counterActivity.map((ctr) => (
              <div
                key={ctr.counterId}
                className="rounded-xl bg-[#070B18]/75 border border-white/10 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#F2F6FF] truncate">{ctr.counterName}</div>
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${
                      ctr.status === 'active'
                        ? 'text-emerald-300'
                        : ctr.status === 'paused'
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {ctr.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 font-mono tabular-nums">
                  <span>Serving: {ctr.nowServingToken ?? 'Idle'}</span>
                  <span>Queued: {ctr.waitingAssigned}</span>
                  <span>Served today: {ctr.servedToday}</span>
                  <span>Avg: {ctr.avgServiceMinutes !== null ? `${ctr.avgServiceMinutes}m` : '—'}</span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ctr.utilizationPercent >= 80
                        ? 'bg-rose-400'
                        : ctr.utilizationPercent >= 45
                          ? 'bg-amber-400'
                          : 'bg-[#00D9FF]'
                    }`}
                    style={{ width: `${ctr.utilizationPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
