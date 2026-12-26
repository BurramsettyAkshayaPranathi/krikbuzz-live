import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, AlertCircle, RefreshCw, ShieldCheck, Zap, Radio } from 'lucide-react';
import { feedApi } from '../services/api';
import type { FeedMatchDto, FeedMatchesResponse } from '../types';
import { LiveMatchStrip } from '../components/LiveMatchStrip';
import { MatchCard } from '../components/MatchCard';
import { SeriesRail } from '../components/SeriesRail';
import { TeamCrest } from '../components/TeamCrest';

type StatusFilter = 'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED';
type FormatFilter = 'ALL' | 'T20' | 'ODI' | 'TEST';

export const LandingPage: React.FC = () => {
  const [feed, setFeed] = useState<FeedMatchesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');
  const [query, setQuery] = useState('');

  const loadData = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    feedApi
      .matches()
      .then(setFeed)
      .catch(() => {
        if (!silent) setError('Unable to reach the Krikbuzz backend. Check that Spring Boot is running.');
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadData(false);
    // Keep live SportScore feed refreshed within sensible 45s TTL window
    const timer = window.setInterval(() => loadData(true), 45_000);
    return () => window.clearInterval(timer);
  }, [loadData]);

  const allMatches = useMemo<FeedMatchDto[]>(() => {
    if (!feed) return [];
    const list: FeedMatchDto[] = [];
    if (feed.demoMatch) list.push(feed.demoMatch);
    list.push(...feed.live, ...feed.upcoming, ...feed.completed);
    return list;
  }, [feed]);

  const stripMatches = useMemo<FeedMatchDto[]>(() => {
    if (!feed) return [];
    const items: FeedMatchDto[] = [...feed.live];
    if (feed.demoMatch) items.unshift(feed.demoMatch);
    return items;
  }, [feed]);

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allMatches.filter((m) => {
      if (statusFilter !== 'ALL' && m.statusCategory !== statusFilter) return false;
      if (formatFilter !== 'ALL' && !m.format.toUpperCase().includes(formatFilter)) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.venue.toLowerCase().includes(q) ||
        m.competition.toLowerCase().includes(q) ||
        m.teams.some((t) => t.name.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q))
      );
    });
  }, [allMatches, statusFilter, formatFilter, query]);

  const featured = feed?.featured ?? feed?.demoMatch ?? null;

  return (
    <div>
      <LiveMatchStrip matches={stripMatches} />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-7 sm:px-6 sm:py-9">
        {/* Featured Broadcast Hero */}
        <section aria-label="Featured live match">
          {loading ? (
            <div className="panel-surface h-72 animate-pulse" />
          ) : error && !feed ? (
            <div className="panel-surface flex flex-col items-center gap-3 p-10 text-center">
              <AlertCircle className="h-9 w-9 text-signal-wicket" />
              <p className="text-sm text-slate-300">{error}</p>
              <button type="button" onClick={() => loadData(false)} className="btn-primary text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          ) : featured ? (
            <div className="panel-surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stadium-800 bg-stadium-850/95 px-5 py-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="broadcast-pill-live">
                    <span className="h-1.5 w-1.5 rounded-full bg-signal-live animate-live-dot" />
                    {featured.statusCategory}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-slate-200">{featured.format}</span>
                  <span className="text-stadium-600">·</span>
                  <span className="truncate text-slate-300">{featured.competition}</span>
                </div>
                <span className={featured.dataSource === 'DEMO' ? 'broadcast-pill-demo' : 'broadcast-pill-real'}>
                  {featured.dataSource === 'DEMO' ? 'Simulator Demo · 2.8s Feed' : 'Real Match · SportScore'}
                </span>
              </div>

              <div className="grid gap-7 p-6 lg:grid-cols-12 lg:items-center lg:p-8">
                <div className="space-y-5 lg:col-span-8">
                  <div className="space-y-1">
                    <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl lg:text-6xl">
                      {featured.title}
                    </h1>
                    <p className="text-xs text-slate-400">{featured.venue}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {[0, 1].map((idx) => {
                      const team = featured.teams[idx];
                      if (!team) return null;
                      const score =
                        featured.scores.find((s) => s.inning.toLowerCase().startsWith(team.name.toLowerCase())) ??
                        (featured.scores.length > idx ? featured.scores[idx] : undefined);
                      return (
                        <div
                          key={team.name}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-stadium-700/80 bg-stadium-950/90 px-4 py-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <TeamCrest name={team.name} shortName={team.shortName} logoUrl={team.logoUrl} size="lg" />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-white">{team.name}</div>
                              <div className="font-mono text-[11px] uppercase text-slate-400">{team.shortName}</div>
                            </div>
                          </div>
                          {score ? (
                            <div className="text-right font-mono tabular-nums">
                              <div className="text-3xl font-extrabold tracking-tight text-white">
                                {score.runs}/{score.wickets}
                              </div>
                              <div className="text-[11px] font-semibold text-teal-300">{score.oversDisplay} ov</div>
                            </div>
                          ) : (
                            <span className="font-mono text-xs text-slate-500">Yet to bat</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-sm font-semibold text-volt-300">{featured.statusText}</p>
                </div>

                <div className="flex flex-col gap-3 border-t border-stadium-800 pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                  <p className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
                    Every Ball. Every Moment. <span className="text-volt-400">Every Fan.</span>
                  </p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Real cricket scores and scorecards from SportScore alongside an always-live WebSocket Demo Arena with sequence replay, over predictions, AI-moderated chat, and grounded Gemini AI.
                  </p>
                  <div className="flex flex-col gap-2.5 pt-1">
                    <Link to={`/match/${encodeURIComponent(featured.id)}`} className="btn-primary w-full py-2.5 text-xs">
                      <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                      Open Match Centre
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {featured.dataSource !== 'DEMO' && feed?.demoMatch && (
                      <Link to="/match/demo" className="btn-teal w-full py-2 text-xs">
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        Enter Live Demo Arena
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Match Discovery Hub */}
        <section aria-label="Matches directory" className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Match status filter">
              {(
                [
                  ['ALL', `All (${allMatches.length})`],
                  ['LIVE', `Live (${(feed?.live.length ?? 0) + (feed?.demoMatch?.statusCategory === 'LIVE' ? 1 : 0)})`],
                  ['UPCOMING', `Upcoming (${feed?.upcoming.length ?? 0})`],
                  ['COMPLETED', `Results (${feed?.completed.length ?? 0})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === key}
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    statusFilter === key
                      ? 'bg-volt-400 text-stadium-950 shadow-volt'
                      : 'border border-stadium-700 bg-stadium-900 text-slate-300 hover:bg-stadium-850 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border border-stadium-700 bg-stadium-900 p-0.5">
                {(['ALL', 'T20', 'ODI', 'TEST'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormatFilter(fmt)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                      formatFilter === fmt ? 'bg-teal-500/20 text-teal-200' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <label htmlFor="match-search" className="sr-only">Search matches</label>
                <input
                  id="match-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Team, venue, or league…"
                  className="input-field py-2 pl-8 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() => loadData(false)}
                className="btn-secondary px-3 py-2 text-xs"
                aria-label="Refresh matches"
                title="Refresh SportScore matches"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {feed?.provider && !feed.provider.available && feed.provider.enabled && feed.live.length === 0 && !loading && (
            <div className="rounded-xl border border-signal-warn/35 bg-signal-warn/10 px-4 py-2.5 text-xs text-amber-200">
              {feed.provider.message} Showing the independent always-live Demo Arena below.
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="panel-surface h-48 animate-pulse" />
              ))}
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="panel-surface p-10 text-center text-sm text-slate-400">
              No matches match the current filters. Try switching to <strong className="text-white">All</strong> or clearing your search.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMatches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          )}
        </section>

        {/* Active Competitions */}
        <SeriesRail
          competitions={feed?.competitions ?? []}
          loading={loading}
          onSelect={(compName) => {
            setStatusFilter('ALL');
            setFormatFilter('ALL');
            setQuery(compName);
            window.scrollTo({ top: 380, behavior: 'smooth' });
          }}
        />

        {/* Clear Separation Strip */}
        <section className="panel-surface flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-slate-300">
          <div className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-300" aria-hidden="true" />
            <span>
              Real matches from <strong className="text-white">SportScore</strong> never mix with simulated <strong className="text-volt-300">Demo Arena</strong> deliveries.
            </span>
          </div>
          <Link to="/match/demo" className="font-semibold text-volt-400 hover:text-volt-300">
            Predict &amp; Chat in Demo Arena →
          </Link>
        </section>
      </div>
    </div>
  );
};
