import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [waking, setWaking] = useState(false);
  const retryTimer = useRef<number | undefined>(undefined);
  const retryCount = useRef(0);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');
  const [query, setQuery] = useState('');

  const loadData = useCallback((silent = false) => {
    if (!silent) {
      window.clearTimeout(retryTimer.current);
      setLoading(true);
    }
    setError(null);
    feedApi
      .matches()
      .then((data) => {
        window.clearTimeout(retryTimer.current);
        retryCount.current = 0;
        setFeed(data);
        setWaking(false);
        setLoading(false);
      })
      .catch(() => {
        if (silent) return;
        // A sleeping server can take a minute or more to start, so keep trying.
        if (retryCount.current < 24) {
          retryCount.current += 1;
          setWaking(true);
          retryTimer.current = window.setTimeout(() => loadData(false), 5000);
          return;
        }
        retryCount.current = 0;
        setWaking(false);
        setLoading(false);
        setError('The server is taking longer than usual to start. Please click Retry.');
      });
  }, []);

  useEffect(() => {
    loadData(false);
    const timer = window.setInterval(() => loadData(true), 45_000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(retryTimer.current);
    };
  }, [loadData]);

  // Show the message if the first request is simply slow to answer.
  useEffect(() => {
    if (!loading) return;
    const slow = window.setTimeout(() => setWaking(true), 4000);
    return () => window.clearTimeout(slow);
  }, [loading]);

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
        <section aria-label="Featured live match">
          {loading ? (
            <div
              className="panel-surface flex h-72 flex-col items-center justify-center gap-3 p-6 text-center"
              role="status"
            >
              <RefreshCw className="h-8 w-8 animate-spin text-brand-600" />
              {waking && (
                <>
                  <p className="text-sm font-bold text-ink">Waking up the server…</p>
                  <p className="text-xs text-muted">
                    The first load can take a minute or two. This page will update by itself.
                  </p>
                </>
              )}
            </div>
          ) : error && !feed ? (
            <div className="panel-surface flex flex-col items-center gap-3 p-10 text-center">
              <AlertCircle className="h-9 w-9 text-red-600" />
              <p className="text-sm text-muted">{error}</p>
              <button type="button" onClick={() => loadData(false)} className="btn-primary text-xs">
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          ) : featured ? (
            <div className="panel-surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft/70 px-5 py-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="broadcast-pill-live">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-live-dot" />
                    {featured.statusCategory}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-ink">{featured.format}</span>
                  <span className="text-line">·</span>
                  <span className="truncate font-medium text-muted">{featured.competition}</span>
                </div>
                <span className={featured.dataSource === 'DEMO' ? 'broadcast-pill-demo' : 'broadcast-pill-real'}>
                  {featured.dataSource === 'DEMO' ? 'Simulator Demo · 2.8s Feed' : 'Real Match · SportScore'}
                </span>
              </div>

              <div className="grid gap-7 p-6 lg:grid-cols-12 lg:items-center lg:p-8">
                <div className="space-y-5 lg:col-span-8">
                  <div className="space-y-1">
                    <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl lg:text-6xl">
                      {featured.title}
                    </h1>
                    <p className="text-xs font-medium text-muted">{featured.venue}</p>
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
                          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-canvas px-4 py-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <TeamCrest name={team.name} shortName={team.shortName} logoUrl={team.logoUrl} size="lg" />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-ink">{team.name}</div>
                              <div className="font-mono text-[11px] uppercase text-muted">{team.shortName}</div>
                            </div>
                          </div>
                          {score ? (
                            <div className="text-right font-mono tabular-nums">
                              <div className="text-3xl font-extrabold tracking-tight text-ink">
                                {score.runs}/{score.wickets}
                              </div>
                              <div className="text-[11px] font-bold text-brand-600">{score.oversDisplay} ov</div>
                            </div>
                          ) : (
                            <span className="font-mono text-xs text-muted">Yet to bat</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-sm font-semibold text-brand-700">{featured.statusText}</p>
                </div>

                <div className="flex flex-col gap-3 border-t border-line pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                  <p className="font-display text-xl font-extrabold uppercase tracking-wide text-ink">
                    Every Ball. Every Moment. <span className="text-brand-600">Every Fan.</span>
                  </p>
                  <p className="text-xs leading-relaxed text-muted">
                    Real cricket scores and scorecards from SportScore alongside an always-live WebSocket Demo Arena with sequence replay, over predictions, AI-moderated chat, and grounded Gemini AI.
                  </p>
                  <div className="flex flex-col gap-2.5 pt-1">
                    <Link to={`/match/${encodeURIComponent(featured.id)}`} className="btn-primary w-full py-2.5 text-xs">
                      <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                      Open Match Centre
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {featured.dataSource !== 'DEMO' && feed?.demoMatch && (
                      <Link to="/match/demo" className="btn-soft w-full py-2 text-xs">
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
                      ? 'bg-brand-600 text-white shadow-brand'
                      : 'border border-line bg-surface text-muted hover:bg-soft hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border border-line bg-soft p-0.5">
                {(['ALL', 'T20', 'ODI', 'TEST'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormatFilter(fmt)}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
                      formatFilter === fmt ? 'bg-surface text-brand-700 shadow-sm' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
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
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              {feed.provider.message} Showing the independent always-live Demo Arena below.
            </div>
          )}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="panel-surface h-48 animate-pulse bg-soft/60" />
              ))}
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="panel-surface p-10 text-center text-sm text-muted">
              No matches match the current filters. Try switching to <strong className="text-ink">All</strong> or clearing your search.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMatches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          )}
        </section>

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

        <section className="panel-soft flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-muted">
          <div className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <span>
              Real matches from <strong className="text-ink">SportScore</strong> never mix with simulated <strong className="text-brand-700">Demo Arena</strong> deliveries.
            </span>
          </div>
          <Link to="/match/demo" className="font-semibold text-brand-600 hover:underline">
            Predict &amp; Chat in Demo Arena →
          </Link>
        </section>
      </div>
    </div>
  );
};
