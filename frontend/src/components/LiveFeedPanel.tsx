import React from 'react';
import { Sparkles } from 'lucide-react';
import type { BallDto } from '../types';
import { BallChip } from './BallChip';
import { formatTime } from '../utils/format';

export const LiveFeedPanel: React.FC<{ balls: BallDto[] }> = ({ balls }) => {
  return (
    <div className="panel-surface flex flex-col">
      <div className="flex items-center justify-between border-b border-pitch-800 px-4 py-3">
        <h2 className="text-sm font-semibold text-white">Ball-by-Ball &amp; AI Commentary</h2>
        <span className="font-mono text-xs text-slate-400">{balls.length} deliveries</span>
      </div>

      <div className="max-h-[540px] divide-y divide-pitch-800/70 overflow-y-auto" role="log" aria-live="polite" aria-label="Ball by ball commentary feed">
        {balls.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Waiting for the simulator to bowl the first delivery…
          </div>
        ) : (
          balls.map((b) => (
            <article key={b.seq} className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-pitch-850/60">
              <div className="flex w-14 shrink-0 flex-col items-center gap-1 pt-0.5">
                <BallChip label={b.eventLabel} wicket={b.wicket} size="sm" />
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {b.oversDisplay}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-100">{b.description}</p>
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    #{b.seq} · {formatTime(b.createdAt)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-slate-400">
                  <span>Inn {b.innings} · Over {b.over}</span>
                  <span className="font-mono text-slate-300">{b.scoreRuns}/{b.scoreWickets}</span>
                  <span className="font-mono">RR {b.runRate.toFixed(2)}</span>
                </div>

                {b.commentary ? (
                  <p className="mt-1 flex items-start gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 text-xs text-emerald-200">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>
                      {b.commentary}
                      {b.commentarySource === 'GEMINI' && (
                        <span className="ml-1.5 rounded bg-emerald-500/20 px-1 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
                          Gemini
                        </span>
                      )}
                    </span>
                  </p>
                ) : (
                  <p className="text-[11px] italic text-slate-500">Generating AI commentary line…</p>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
