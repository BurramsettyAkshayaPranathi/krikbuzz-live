import React from 'react';
import { Bell, BellOff, Users, MapPin } from 'lucide-react';
import type { BallDto, InningsDto, MatchSummaryDto } from '../types';
import type { WsStatus } from '../hooks/useMatchSocket';
import { ConnectionBadge } from './ConnectionBadge';
import { BallChip } from './BallChip';

interface Props {
  match: MatchSummaryDto;
  currentInnings: InningsDto | null;
  recentBalls: BallDto[];
  wsStatus: WsStatus;
  lastSeq: number;
  alertsSupported: boolean;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
}

export const ScoreboardHeader: React.FC<Props> = ({
  match,
  currentInnings,
  recentBalls,
  wsStatus,
  lastSeq,
  alertsSupported,
  alertsEnabled,
  onToggleAlerts,
}) => {
  const inn1 = match.innings.find((i) => i.inningsNumber === 1);
  const inn2 = match.innings.find((i) => i.inningsNumber === 2);
  const activeInn = currentInnings || inn1 || null;
  const last12 = recentBalls.slice(0, 12).reverse();

  const runsNeeded =
    match.currentInnings === 2 && match.targetRuns && activeInn
      ? Math.max(0, match.targetRuns - activeInn.totalRuns)
      : null;
  const ballsLeft =
    match.currentInnings === 2 && activeInn
      ? Math.max(0, match.totalOvers * 6 - activeInn.legalBalls)
      : null;

  return (
    <section
      className="panel-surface overflow-hidden"
      aria-label="Live scoreboard"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pitch-800 bg-pitch-850/80 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold text-emerald-400">{match.seriesName}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {match.venue}
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline font-mono">Cycle #{match.matchCycle}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-pitch-700 bg-pitch-900 px-2.5 py-1 text-xs text-slate-300">
            <Users className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span className="tabular-nums">{match.activeClients}</span>
            <span className="hidden sm:inline">watching</span>
          </span>
          {alertsSupported && (
            <button
              type="button"
              onClick={onToggleAlerts}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                alertsEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-pitch-700 bg-pitch-900 text-slate-300 hover:border-pitch-600'
              }`}
              aria-pressed={alertsEnabled}
              title="Toggle browser push notifications for wickets"
            >
              {alertsEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{alertsEnabled ? 'Alerts On' : 'Wicket Alerts'}</span>
            </button>
          )}
          <ConnectionBadge status={wsStatus} lastSeq={lastSeq} />
        </div>
      </div>

      <div className="px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            {inn1 && (
              <div className="flex items-baseline gap-3">
                <span className="w-12 rounded bg-pitch-800 px-2 py-0.5 text-center font-mono text-xs font-bold text-slate-200">
                  {inn1.battingShort}
                </span>
                <span className={`font-mono tabular-nums ${match.currentInnings === 1 ? 'text-3xl sm:text-4xl font-bold text-white' : 'text-xl font-semibold text-slate-400'}`}>
                  {inn1.totalRuns}/{inn1.wickets}
                </span>
                <span className="font-mono text-sm tabular-nums text-slate-400">
                  ({inn1.oversDisplay} ov)
                </span>
                {match.currentInnings === 1 && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                    BATTING
                  </span>
                )}
              </div>
            )}

            {inn2 ? (
              <div className="flex items-baseline gap-3">
                <span className="w-12 rounded bg-pitch-800 px-2 py-0.5 text-center font-mono text-xs font-bold text-slate-200">
                  {inn2.battingShort}
                </span>
                <span className={`font-mono tabular-nums ${match.currentInnings === 2 ? 'text-3xl sm:text-4xl font-bold text-white' : 'text-xl font-semibold text-slate-400'}`}>
                  {inn2.totalRuns}/{inn2.wickets}
                </span>
                <span className="font-mono text-sm tabular-nums text-slate-400">
                  ({inn2.oversDisplay} ov)
                </span>
                {match.currentInnings === 2 && match.status !== 'COMPLETED' && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                    CHASING
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-baseline gap-3 text-slate-500">
                <span className="w-12 rounded bg-pitch-850 px-2 py-0.5 text-center font-mono text-xs font-semibold">
                  {match.teamBShort}
                </span>
                <span className="text-sm">Yet to bat</span>
              </div>
            )}

            <p className="text-xs text-slate-400" aria-live="polite">
              {match.resultSummary ? (
                <span className="font-semibold text-emerald-300">{match.resultSummary} · Restarting next live match shortly</span>
              ) : runsNeeded !== null && ballsLeft !== null ? (
                <span className="text-emerald-300 font-medium">
                  {activeInn?.battingTeam} need {runsNeeded} runs from {ballsLeft} balls (Target {match.targetRuns})
                </span>
              ) : (
                match.tossSummary
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[380px]">
            <div className="rounded-lg border border-pitch-800 bg-pitch-950/70 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-500">CRR</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-400">
                {activeInn ? activeInn.runRate.toFixed(2) : '0.00'}
              </div>
            </div>
            <div className="rounded-lg border border-pitch-800 bg-pitch-950/70 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-500">Extras</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {activeInn ? activeInn.extrasTotal : 0}
              </div>
            </div>
            <div className="rounded-lg border border-pitch-800 bg-pitch-950/70 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-500">Overs</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {activeInn ? activeInn.oversDisplay : '0.0'}
                <span className="text-xs font-normal text-slate-500">/{match.totalOvers}</span>
              </div>
            </div>
            <div className="rounded-lg border border-pitch-800 bg-pitch-950/70 px-3 py-2.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-500">Seq</div>
              <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-200">
                #{lastSeq}
              </div>
            </div>
          </div>
        </div>

        {activeInn && (
          <div className="mt-5 flex flex-col gap-3 border-t border-pitch-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300">
              <span>
                <span className="text-slate-500">Striker:</span>{' '}
                <strong className="text-white">{activeInn.strikerName}*</strong>
              </span>
              <span>
                <span className="text-slate-500">Non-striker:</span>{' '}
                <span className="text-slate-200">{activeInn.nonStrikerName}</span>
              </span>
              <span>
                <span className="text-slate-500">Bowler:</span>{' '}
                <span className="text-emerald-300 font-medium">{activeInn.bowlerName}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Recent deliveries">
              <span className="mr-1 shrink-0 text-[11px] uppercase tracking-wider text-slate-500">Recent</span>
              {last12.length === 0 ? (
                <span className="text-xs text-slate-500">Awaiting first ball…</span>
              ) : (
                last12.map((b) => (
                  <BallChip key={b.seq} label={b.eventLabel} wicket={b.wicket} size="sm" />
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
