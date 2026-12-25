import React from 'react';
import { BarChart3 } from 'lucide-react';
import type { OverRunDto } from '../types';

export const RunRateChart: React.FC<{ data: OverRunDto[] }> = ({ data }) => {
  const maxRuns = Math.max(12, ...data.map((d) => d.runs));

  return (
    <div className="panel-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-white">
          <BarChart3 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          Runs per Over (Manhattan)
        </h3>
        <span className="text-[11px] text-slate-400">Red dot = wicket</span>
      </div>

      {data.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">Over data appears after deliveries are bowled.</div>
      ) : (
        <div className="flex h-40 items-end gap-1.5 overflow-x-auto pb-2" role="img" aria-label="Bar chart of runs scored in each over">
          {data.map((d) => {
            const heightPct = Math.max(8, Math.round((d.runs / maxRuns) * 100));
            return (
              <div key={`${d.innings}-${d.over}`} className="flex min-w-[26px] flex-col items-center gap-1">
                <span className="font-mono text-[10px] tabular-nums text-slate-400">{d.runs}</span>
                <div className="relative flex h-24 w-5 items-end justify-center">
                  <div
                    className={`w-full rounded-t transition-all ${
                      d.innings === 1 ? 'bg-emerald-500/80' : 'bg-sky-400/80'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`Inn ${d.innings} Over ${d.over}: ${d.runs} runs, ${d.wickets} wkt(s)`}
                  />
                  {d.wickets > 0 && (
                    <span className="absolute -top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-pitch-900" />
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500">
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
