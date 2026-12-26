import React, { useState } from 'react';
import { Trophy } from 'lucide-react';
import type { CompetitionDto } from '../types';

const CompetitionLogo: React.FC<{ name: string; url: string | null }> = ({ name, url }) => {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        src={url}
        alt={`${name} logo`}
        onError={() => setFailed(true)}
        className="h-9 w-9 shrink-0 rounded-lg border border-line bg-surface object-contain p-1"
        loading="lazy"
      />
    );
  }
  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-200 bg-brand-50 text-brand-600">
      <Trophy className="h-4 w-4" aria-hidden="true" />
    </span>
  );
};

export const SeriesRail: React.FC<{
  competitions: CompetitionDto[];
  loading: boolean;
  onSelect?: (name: string) => void;
}> = ({ competitions, loading, onSelect }) => (
  <section id="competitions" aria-label="Active cricket competitions" className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200">
          <Trophy className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink sm:text-3xl">
          Competitions on Air
        </h2>
      </div>
      <a
        href="https://sportscore.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-[11px] font-semibold text-brand-600 hover:underline"
      >
        Powered by SportScore ↗
      </a>
    </div>

    {loading ? (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="panel-surface h-20 animate-pulse bg-soft/60" />
        ))}
      </div>
    ) : competitions.length === 0 ? (
      <div className="panel-surface px-5 py-6 text-xs text-muted">
        No active SportScore competitions loaded right now. Try refreshing or open the live Demo Arena.
      </div>
    ) : (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {competitions.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => onSelect?.(c.name)}
            className="panel-surface flex items-center gap-3 p-3.5 text-left transition hover:border-brand-400 hover:bg-soft/40"
          >
            <CompetitionLogo name={c.name} url={c.logoUrl} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{c.name}</div>
              <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-muted">
                <span>{c.country || 'International'}</span>
                <span>·</span>
                <span>{c.matchCount} match{c.matchCount === 1 ? '' : 'es'}</span>
              </div>
            </div>
            {c.liveCount > 0 && (
              <span className="broadcast-pill-live shrink-0">{c.liveCount} Live</span>
            )}
          </button>
        ))}
      </div>
    )}
  </section>
);
