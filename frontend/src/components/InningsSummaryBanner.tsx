import React from 'react';
import { FileText } from 'lucide-react';
import type { InningsSummaryDto } from '../types';

export const InningsSummaryBanner: React.FC<{ summaries: InningsSummaryDto[] }> = ({ summaries }) => {
  if (summaries.length === 0) return null;

  return (
    <div className="space-y-3">
      {summaries.map((s) => (
        <section key={s.innings} className="rounded-2xl border border-volt-400/35 bg-volt-400/5 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-volt-300">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Innings {s.innings} AI Summary
            </h3>
            <span className="rounded-md bg-volt-400/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-volt-300">
              {s.source}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-200">{s.summary}</p>
          {s.highlights.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-xs text-slate-200">
              {s.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-volt-400" aria-hidden="true" />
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
