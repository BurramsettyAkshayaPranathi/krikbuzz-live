import React from 'react';
import { BarChart3 } from 'lucide-react';
import type { OverRunDto } from '../types';

export const RunRateChart: React.FC<{ data: OverRunDto[] }> = ({ data }) => {
  const maxRuns = Math.max(12, ...data.map((d) => d.runs));

  return (
    <div className="panel-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-ink">
          <BarChart3 className="h-4 w-4 text-brand-600" aria-hidden="true" />
          Runs per Over
        </h3>
        <span className="font-mono text-[10px] font-medium text-muted">
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-600" />
          Wicket
        </span>
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted">Over chart fills as deliveries are bowled.</div>
      ) : (
        <div className="flex h-44 items-end gap-2 overflow-x-auto pb-2" role="img" aria-label="Bar chart of runs scored per over">
          {data.map((d) => {
            const heightPct = Math.max(8, Math.round((d.runs / maxRuns) * 100));
            return (
              <div key={`${d.innings}-${d.over}`} className="flex min-w-[28px] flex-col items-center gap-1">
                <span className="font-mono text-[10px] font-bold tabular-nums text-ink">{d.runs}</span>
                <div className="relative flex h-28 w-5 items-end justify-center">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      d.innings === 1 ? 'bg-brand-600' : 'bg-sky-600'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`Inn ${d.innings} Over ${d.over}: ${d.runs} runs, ${d.wickets} wkt(s)`}
                  />
                  {d.wickets > 0 && (
                    <span className="absolute -top-2 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-surface" />
                  )}
                </div>
                <span className="font-mono text-[10px] text-muted">
                  {d.innings}.{d.over}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
