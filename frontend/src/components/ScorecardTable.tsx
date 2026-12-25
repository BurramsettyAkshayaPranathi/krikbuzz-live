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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pitch-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-white">Full Scorecard</h2>
        <div className="flex gap-1.5" role="tablist" aria-label="Innings selector">
          {innings.map((i) => (
            <button
              key={i.inningsNumber}
              type="button"
              role="tab"
              aria-selected={selectedInn === i.inningsNumber}
              onClick={() => setSelectedInn(i.inningsNumber)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                selectedInn === i.inningsNumber
                  ? 'bg-emerald-500 text-pitch-950'
                  : 'border border-pitch-700 bg-pitch-950 text-slate-300 hover:bg-pitch-800'
              }`}
            >
              {i.battingShort} ({i.totalRuns}/{i.wickets})
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-pitch-950/60 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Batter</th>
              <th className="px-2 py-2.5 text-right">R</th>
              <th className="px-2 py-2.5 text-right">B</th>
              <th className="px-2 py-2.5 text-right">4s</th>
              <th className="px-2 py-2.5 text-right">6s</th>
              <th className="px-4 py-2.5 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-pitch-800/70">
            {batters.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-4 text-center text-slate-500">No batting data yet</td></tr>
            ) : (
              batters.map((b) => (
                <tr key={`${b.innings}-${b.playerName}`} className="hover:bg-pitch-850/40">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-white">{b.playerName}{!b.out ? '*' : ''}</div>
                    <div className="text-[11px] text-slate-500">{b.out ? b.dismissalText : 'not out'}</div>
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-white">{b.runs}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.balls}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-400">{b.fours}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-400">{b.sixes}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-300">{b.strikeRate.toFixed(1)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inn && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-pitch-800 bg-pitch-950/50 px-4 py-2 text-xs text-slate-400">
          <span>
            Extras: <strong className="font-mono text-white">{inn.extrasTotal}</strong>{' '}
            (wd {inn.extrasWide}, nb {inn.extrasNoBall}, b {inn.extrasBye}, lb {inn.extrasLegBye})
          </span>
          <span className="font-mono text-white">
            Total: {inn.totalRuns}/{inn.wickets} ({inn.oversDisplay} ov)
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-pitch-950/60 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Bowler</th>
              <th className="px-2 py-2.5 text-right">O</th>
              <th className="px-2 py-2.5 text-right">R</th>
              <th className="px-2 py-2.5 text-right">W</th>
              <th className="px-4 py-2.5 text-right">Econ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-pitch-800/70">
            {bowlers.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-4 text-center text-slate-500">No bowling data yet</td></tr>
            ) : (
              bowlers.map((b) => (
                <tr key={`${b.innings}-${b.playerName}`} className="hover:bg-pitch-850/40">
                  <td className="px-4 py-2.5 font-medium text-white">{b.playerName}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.oversDisplay}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.runsConceded}</td>
                  <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-emerald-400">{b.wickets}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.economy.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
