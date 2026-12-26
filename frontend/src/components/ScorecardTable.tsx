import React, { useState } from 'react';
import type { BatterStatDto, BowlerStatDto, InningsDto } from '../types';

interface Props {
  innings: InningsDto[];
  battingCard: BatterStatDto[];
  bowlingCard: BowlerStatDto[];
}

export const ScorecardTable: React.FC<Props> = ({ innings, battingCard, bowlingCard }) => {
  const [selectedInn, setSelectedInn] = useState<number>(innings[innings.length - 1]?.inningsNumber ?? 1);
  const inn = innings.find((i) => i.inningsNumber === selectedInn) ?? innings[0];
  const batters = battingCard.filter((b) => b.innings === selectedInn);
  const bowlers = bowlingCard.filter((b) => b.innings === selectedInn);

  return (
    <div className="panel-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft/60 px-5 py-3">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">Full Scorecard</h2>
        <div className="flex gap-1.5" role="tablist" aria-label="Innings selector">
          {innings.map((i) => (
            <button
              key={i.inningsNumber}
              type="button"
              role="tab"
              aria-selected={selectedInn === i.inningsNumber}
              onClick={() => setSelectedInn(i.inningsNumber)}
              className={`rounded-lg px-3 py-1 font-mono text-xs font-bold transition ${
                selectedInn === i.inningsNumber
                  ? 'bg-brand-600 text-white shadow-brand'
                  : 'border border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {i.battingShort} {i.totalRuns}/{i.wickets}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-canvas font-mono text-[10px] uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-2.5">Batter</th>
              <th className="px-2 py-2.5 text-right">R</th>
              <th className="px-2 py-2.5 text-right">B</th>
              <th className="px-2 py-2.5 text-right">4s</th>
              <th className="px-2 py-2.5 text-right">6s</th>
              <th className="px-5 py-2.5 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {batters.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-6 text-center text-muted">No batting data yet</td></tr>
            ) : (
              batters.map((b) => (
                <tr key={`${b.innings}-${b.playerName}`} className="hover:bg-canvas">
                  <td className="px-5 py-2.5">
                    <div className="font-semibold text-ink">{b.playerName}{!b.out ? '*' : ''}</div>
                    <div className="text-[11px] text-muted">{b.out ? b.dismissalText : 'not out'}</div>
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-ink">{b.runs}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{b.balls}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-sky-700">{b.fours}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-brand-700">{b.sixes}</td>
                  <td className="px-5 py-2.5 text-right font-mono font-semibold tabular-nums text-ink">{b.strikeRate.toFixed(1)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inn && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-line bg-soft/60 px-5 py-2.5 font-mono text-xs text-muted">
          <span>
            Extras: <strong className="text-ink">{inn.extrasTotal}</strong>{' '}
            (wd {inn.extrasWide}, nb {inn.extrasNoBall}, b {inn.extrasBye}, lb {inn.extrasLegBye})
          </span>
          <span className="font-bold text-brand-700">
            Total: {inn.totalRuns}/{inn.wickets} ({inn.oversDisplay} ov)
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-canvas font-mono text-[10px] uppercase tracking-wider text-muted">
            <tr>
              <th className="px-5 py-2.5">Bowler</th>
              <th className="px-2 py-2.5 text-right">O</th>
              <th className="px-2 py-2.5 text-right">R</th>
              <th className="px-2 py-2.5 text-right">W</th>
              <th className="px-5 py-2.5 text-right">Econ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {bowlers.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-6 text-center text-muted">No bowling data yet</td></tr>
            ) : (
              bowlers.map((b) => (
                <tr key={`${b.innings}-${b.playerName}`} className="hover:bg-canvas">
                  <td className="px-5 py-2.5 font-semibold text-ink">{b.playerName}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{b.oversDisplay}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{b.runsConceded}</td>
                  <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-brand-700">{b.wickets}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums text-ink">{b.economy.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
