import React from 'react';
import { Sparkles } from 'lucide-react';
import type { BallDto } from '../types';
import { BallChip } from './BallChip';
import { formatTime } from '../utils/format';

export const LiveFeedPanel: React.FC<{ balls: BallDto[] }> = ({ balls }) => (
  <div className="panel-surface flex flex-col overflow-hidden">
    <div className="flex items-center justify-between border-b border-line bg-soft/60 px-5 py-3">
      <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
        Ball-by-Ball &amp; AI Commentary
      </h2>
      <span className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-700">
        {balls.length} balls
      </span>
    </div>

    <div
      className="max-h-[560px] divide-y divide-line overflow-y-auto"
      role="log"
      aria-live="polite"
      aria-label="Ball by ball commentary feed"
    >
      {balls.length === 0 ? (
        <div className="p-10 text-center text-sm text-muted">
          Waiting for the simulator to bowl the first delivery…
        </div>
      ) : (
        balls.map((b) => (
          <article key={b.seq} className="animate-ball-in flex items-start gap-3.5 px-5 py-3.5 transition hover:bg-canvas">
            <div className="flex w-14 shrink-0 flex-col items-center gap-1 pt-0.5">
              <BallChip label={b.eventLabel} wicket={b.wicket} size="sm" />
              <span className="font-mono text-[11px] font-medium tabular-nums text-muted">{b.oversDisplay}</span>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{b.description}</p>
                <span className="font-mono text-[10px] tabular-nums text-muted">
                  #{b.seq} · {formatTime(b.createdAt)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-muted">
                <span>Inn {b.innings} · Ov {b.over}</span>
                <span className="font-semibold text-ink">{b.scoreRuns}/{b.scoreWickets}</span>
                <span className="font-semibold text-brand-600">RR {b.runRate.toFixed(2)}</span>
              </div>

              {b.commentary ? (
                <p className="flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs leading-relaxed text-ink">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                  <span>
                    {b.commentary}
                    {b.commentarySource === 'GEMINI' && (
                      <span className="ml-1.5 rounded bg-brand-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                        Gemini
                      </span>
                    )}
                  </span>
                </p>
              ) : (
                <p className="text-[11px] italic text-muted">Generating AI commentary…</p>
              )}
            </div>
          </article>
        ))
      )}
    </div>
  </div>
);
