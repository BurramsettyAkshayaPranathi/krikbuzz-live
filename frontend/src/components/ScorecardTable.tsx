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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stadium-800 bg-stadium-850/70 px-5 py-3">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">Full Scorecard</h2>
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
                  ? 'bg-volt-400 text-stadium-950'
                  : 'border border-stadium-700 bg-stadium-950 text-slate-300 hover:bg-stadium-800'
              }`}
            >
              {i.battingShort} {i.totalRuns}/{i.wickets}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-stadium-950/70 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-2.5">Batter</th>
              <th className="px-2 py-2.5 text-right">R</th>
              <th className="px-2 py-2.5 text-right">B</th>
              <th className="px-2 py-2.5 text-right">4s</th>
              <th className="px-2 py-2.5 text-right">6s</th>
              <th className="px-5 py-2.5 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stadium-800/70">
            {batters.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-6 text-center text-slate-500">No batting data yet</td></tr>
            ) : (
              batters.map((b) => (
                <tr key={`${b.innings}-${b.playerName}`} className="hover:bg-stadium-850/40">
                  <td className="px-5 py-2.5">
                    <div className="font-semibold text-white">{b.playerName}{!b.out ? '*' : ''}</div>
                    <div className="text-[11px] text-slate-500">{b.out ? b.dismissalText : 'not out'}</div>
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-white">{b.runs}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.balls}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-sky-300">{b.fours}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-volt-300">{b.sixes}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums text-teal-300">{b.strikeRate.toFixed(1)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {inn && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-stadium-800 bg-stadium-950/60 px-5 py-2.5 font-mono text-xs text-slate-400">
          <span>
            Extras: <strong className="text-white">{inn.extrasTotal}</strong>{' '}
            (wd {inn.extrasWide}, nb {inn.extrasNoBall}, b {inn.extrasBye}, lb {inn.extrasLegBye})
          </span>
          <span className="font-bold text-volt-300">
            Total: {inn.totalRuns}/{inn.wickets} ({inn.oversDisplay} ov)
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-stadium-950/70 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-2.5">Bowler</th>
              <th className="px-2 py-2.5 text-right">O</th>
              <th className="px-2 py-2.5 text-right">R</th>
              <th className="px-2 py-2.5 text-right">W</th>
              <th className="px-5 py-2.5 text-right">Econ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stadium-800/70">
            {bowlers.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-6 text-center text-slate-500">No bowling data yet</td></tr>
            ) : (
              bowlers.map((b) => (
                <tr key={`${b.innings}-${b.playerName}`} className="hover:bg-stadium-850/40">
                  <td className="px-5 py-2.5 font-semibold text-white">{b.playerName}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.oversDisplay}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-300">{b.runsConceded}</td>
                  <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-volt-400">{b.wickets}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums text-teal-300">{b.economy.toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
