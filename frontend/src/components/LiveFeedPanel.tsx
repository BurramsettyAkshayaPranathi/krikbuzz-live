import React from 'react';
import { Sparkles } from 'lucide-react';
import type { BallDto } from '../types';
import { BallChip } from './BallChip';
import { formatTime } from '../utils/format';

export const LiveFeedPanel: React.FC<{ balls: BallDto[] }> = ({ balls }) => (
  <div className="panel-surface flex flex-col overflow-hidden">
    <div className="flex items-center justify-between border-b border-stadium-800 bg-stadium-850/70 px-5 py-3">
      <h2 className="font-display text-lg font-bold uppercase tracking-wide text-white">
        Ball-by-Ball &amp; AI Commentary
      </h2>
      <span className="rounded-md bg-stadium-800 px-2 py-0.5 font-mono text-[11px] text-teal-300">
        {balls.length} balls
      </span>
    </div>

    <div
      className="max-h-[560px] divide-y divide-stadium-800/80 overflow-y-auto"
      role="log"
      aria-live="polite"
      aria-label="Ball by ball commentary feed"
    >
      {balls.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-400">
          Waiting for the simulator to bowl the first delivery…
        </div>
      ) : (
        balls.map((b) => (
          <article key={b.seq} className="animate-ball-in flex items-start gap-3.5 px-5 py-3.5 transition hover:bg-stadium-850/60">
            <div className="flex w-14 shrink-0 flex-col items-center gap-1 pt-0.5">
              <BallChip label={b.eventLabel} wicket={b.wicket} size="sm" />
              <span className="font-mono text-[11px] tabular-nums text-slate-400">{b.oversDisplay}</span>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ice">{b.description}</p>
                <span className="font-mono text-[10px] tabular-nums text-slate-500">
                  #{b.seq} · {formatTime(b.createdAt)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-slate-400">
                <span>Inn {b.innings} · Ov {b.over}</span>
                <span className="text-slate-200">{b.scoreRuns}/{b.scoreWickets}</span>
                <span className="text-teal-300">RR {b.runRate.toFixed(2)}</span>
              </div>

              {b.commentary ? (
                <p className="flex items-start gap-2 rounded-xl border border-teal-500/20 bg-teal-500/10 px-3 py-2 text-xs leading-relaxed text-teal-100">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-volt-400" aria-hidden="true" />
                  <span>
                    {b.commentary}
                    {b.commentarySource === 'GEMINI' && (
                      <span className="ml-1.5 rounded bg-volt-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-volt-300">
                        Gemini
                      </span>
                    )}
                  </span>
                </p>
              ) : (
                <p className="text-[11px] italic text-slate-500">Generating AI commentary…</p>
              )}
            </div>
          </article>
        ))
      )}
    </div>
  </div>
);
