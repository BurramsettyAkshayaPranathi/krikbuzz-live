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
    <section className="panel-surface overflow-hidden" aria-label="Live scoreboard">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-soft/65 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand-700">{match.seriesName}</span>
          <span aria-hidden="true" className="text-line">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            {match.venue}
          </span>
          <span aria-hidden="true" className="hidden text-line sm:inline">·</span>
          <span className="hidden font-mono text-[11px] sm:inline">Cycle #{match.matchCycle}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold text-ink">
            <Users className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            <span className="tabular-nums">{match.activeClients}</span>
          </span>
          {alertsSupported && (
            <button
              type="button"
              onClick={onToggleAlerts}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                alertsEnabled
                  ? 'border-brand-300 bg-brand-50 text-brand-700'
                  : 'border-line bg-surface text-muted hover:text-ink'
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

      <div className="px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            {inn1 && (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="w-12 rounded-lg border border-line bg-soft px-2 py-0.5 text-center font-display text-sm font-extrabold tracking-wider text-ink">
                  {inn1.battingShort}
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    match.currentInnings === 1
                      ? 'text-4xl font-extrabold tracking-tight text-ink sm:text-5xl'
                      : 'text-2xl font-bold text-muted'
                  }`}
                >
                  {inn1.totalRuns}/{inn1.wickets}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-muted">
                  ({inn1.oversDisplay} ov)
                </span>
                {match.currentInnings === 1 && <span className="broadcast-pill-demo">Batting</span>}
              </div>
            )}

            {inn2 ? (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="w-12 rounded-lg border border-line bg-soft px-2 py-0.5 text-center font-display text-sm font-extrabold tracking-wider text-ink">
                  {inn2.battingShort}
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    match.currentInnings === 2
                      ? 'text-4xl font-extrabold tracking-tight text-ink sm:text-5xl'
                      : 'text-2xl font-bold text-muted'
                  }`}
                >
                  {inn2.totalRuns}/{inn2.wickets}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-muted">
                  ({inn2.oversDisplay} ov)
                </span>
                {match.currentInnings === 2 && match.status !== 'COMPLETED' && (
                  <span className="broadcast-pill-demo">Chasing</span>
                )}
              </div>
            ) : (
              <div className="flex items-baseline gap-3 text-muted">
                <span className="w-12 rounded-lg border border-line bg-canvas px-2 py-0.5 text-center font-display text-sm font-bold">
                  {match.teamBShort}
                </span>
                <span className="text-xs uppercase tracking-wider">Yet to bat</span>
              </div>
            )}

            <p className="text-xs font-medium text-muted" aria-live="polite">
              {match.resultSummary ? (
                <span className="font-semibold text-brand-700">{match.resultSummary} · Next live cycle starting shortly</span>
              ) : runsNeeded !== null && ballsLeft !== null ? (
                <span className="font-semibold text-brand-700">
                  {activeInn?.battingTeam} need {runsNeeded} runs off {ballsLeft} balls (Target {match.targetRuns})
                </span>
              ) : (
                match.tossSummary
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:min-w-[390px]">
            <div className="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-brand-700">Run Rate</div>
              <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-brand-700">
                {activeInn ? activeInn.runRate.toFixed(2) : '0.00'}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">Overs</div>
              <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-ink">
                {activeInn ? activeInn.oversDisplay : '0.0'}
                <span className="text-xs font-medium text-muted">/{match.totalOvers}</span>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">Extras</div>
              <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-ink">
                {activeInn ? activeInn.extrasTotal : 0}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-soft/60 px-3.5 py-3">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">Sequence</div>
              <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-ink">#{lastSeq}</div>
            </div>
          </div>
        </div>

        {activeInn && (
          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted">
              <span>
                Striker: <strong className="text-ink">{activeInn.strikerName}*</strong>
              </span>
              <span>
                Non-striker: <span className="font-medium text-ink">{activeInn.nonStrikerName}</span>
              </span>
              <span>
                Bowler: <span className="font-semibold text-brand-700">{activeInn.bowlerName}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar" aria-label="Recent deliveries">
              <span className="mr-1 shrink-0 font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">Last 12</span>
              {last12.length === 0 ? (
                <span className="text-xs text-muted">Awaiting first ball…</span>
              ) : (
                last12.map((b) => <BallChip key={b.seq} label={b.eventLabel} wicket={b.wicket} size="sm" />)
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
