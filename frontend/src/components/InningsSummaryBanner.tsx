import React from 'react';
import { FileText } from 'lucide-react';
import type { InningsSummaryDto } from '../types';

export const InningsSummaryBanner: React.FC<{ summaries: InningsSummaryDto[] }> = ({ summaries }) => {
  if (summaries.length === 0) return null;

  return (
    <div className="space-y-3">
      {summaries.map((s) => (
        <section key={s.innings} className="panel-surface border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Innings {s.innings} AI Summary
            </h3>
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
              {s.source}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-200">{s.summary}</p>
          {s.highlights.length > 0 && (
            <ul className="mt-2.5 space-y-1 text-xs text-slate-300">
              {s.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
};
