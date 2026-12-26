import React from 'react';
import { Trophy } from 'lucide-react';
import type { LeaderboardEntryDto } from '../types';

export const LeaderboardPanel: React.FC<{ entries: LeaderboardEntryDto[]; currentUserId?: string }> = ({
  entries,
  currentUserId,
}) => (
  <div className="panel-surface overflow-hidden">
    <div className="flex items-center justify-between border-b border-stadium-800 bg-stadium-850/70 px-4 py-3">
      <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white">
        <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
        Leaderboard
      </h2>
      <span className="font-mono text-[11px] text-slate-400">{entries.length} ranked</span>
    </div>

    {entries.length === 0 ? (
      <div className="p-6 text-center text-xs text-slate-400">
        No scored predictions yet. Lock a pick before the next over starts!
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-stadium-800 bg-stadium-950/60 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">#</th>
              <th className="px-2 py-2.5">Fan</th>
              <th className="px-2 py-2.5 text-right">Exact</th>
              <th className="px-2 py-2.5 text-right">Picks</th>
              <th className="px-4 py-2.5 text-right">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stadium-800/70">
            {entries.map((e) => {
              const isMe = e.userId === currentUserId;
              return (
                <tr key={e.userId} className={isMe ? 'bg-volt-400/10' : 'hover:bg-stadium-850/50'}>
                  <td className="px-4 py-2.5 font-mono font-bold text-slate-300">{e.rank}</td>
                  <td className="px-2 py-2.5 font-semibold text-white">
                    {e.name} {isMe && <span className="ml-1 font-mono text-[9px] uppercase text-volt-300">(you)</span>}
                  </td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-teal-300">{e.exactHits}</td>
                  <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-400">{e.totalPredictions}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-sm font-extrabold tabular-nums text-volt-400">
                    {e.totalPoints}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </div>
);
