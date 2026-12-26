import React from 'react';
import { Link } from 'react-router-dom';
import type { FeedMatchDto } from '../types';

export const LiveMatchStrip: React.FC<{ matches: FeedMatchDto[]; activeId?: string }> = ({ matches, activeId }) => {
  if (matches.length === 0) return null;

  return (
    <div className="border-b border-line bg-soft/75">
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2.5 no-scrollbar sm:px-6">
        <span className="mr-1 shrink-0 rounded-md bg-red-600 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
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
                  ? 'border-brand-600 bg-brand-600 text-white shadow-brand'
                  : 'border-line bg-surface text-ink hover:border-brand-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  m.statusCategory === 'LIVE'
                    ? isCurrent ? 'bg-white animate-live-dot' : 'bg-red-600 animate-live-dot'
                    : 'bg-muted'
                }`}
              />
              <span className="font-display text-sm font-bold tracking-wide">{t1} v {t2}</span>
              {s && (
                <span className={`font-mono text-[11px] font-bold tabular-nums ${isCurrent ? 'text-brand-100' : 'text-brand-600'}`}>
                  {s.runs}/{s.wickets}
                </span>
              )}
              {isDemo && (
                <span className={`rounded px-1 py-0.5 font-mono text-[8px] font-bold ${isCurrent ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-700'}`}>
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
