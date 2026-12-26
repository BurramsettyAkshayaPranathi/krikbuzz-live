import React from 'react';
import { Link } from 'react-router-dom';
import type { FeedMatchDto } from '../types';

export const LiveMatchStrip: React.FC<{ matches: FeedMatchDto[]; activeId?: string }> = ({ matches, activeId }) => {
  if (matches.length === 0) return null;

  return (
    <div className="border-b border-stadium-800/80 bg-stadium-900/85">
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2.5 no-scrollbar sm:px-6">
        <span className="mr-1 shrink-0 rounded-md bg-signal-live/15 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-rose-300">
          On Air
        </span>
        {matches.slice(0, 10).map((m) => {
          const isCurrent = activeId === m.id;
          const s = m.scores[m.scores.length - 1];
          const t1 = m.teams[0]?.shortName ?? 'T1';
          const t2 = m.teams[1]?.shortName ?? 'T2';
          const isDemo = m.dataSource === 'DEMO';
          return (
            <Link
              key={m.id}
              to={`/match/${encodeURIComponent(m.id)}`}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                isCurrent
                  ? 'border-volt-400 bg-volt-400/15 text-white'
                  : 'border-stadium-700/80 bg-stadium-950/80 text-slate-300 hover:border-teal-400/50 hover:text-white'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  m.statusCategory === 'LIVE' ? 'bg-signal-live animate-live-dot' : 'bg-slate-500'
                }`}
              />
              <span className="font-display text-sm font-bold tracking-wide">{t1} v {t2}</span>
              {s && (
                <span className="font-mono text-[11px] font-semibold tabular-nums text-volt-300">
                  {s.runs}/{s.wickets}
                </span>
              )}
              {isDemo && (
                <span className="rounded bg-volt-400/20 px-1 py-0.5 font-mono text-[8px] font-bold text-volt-300">
                  DEMO
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
};
