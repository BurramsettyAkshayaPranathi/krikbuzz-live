import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowUpRight, Zap } from 'lucide-react';
import type { FeedMatchDto } from '../types';
import { TeamCrest } from './TeamCrest';

function formatMatchDate(gmt: string | null): string {
  if (!gmt) return 'Time TBA';
  try {
    const d = new Date(gmt);
    if (Number.isNaN(d.getTime())) return gmt;
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return gmt;
  }
}

export const MatchCard: React.FC<{ match: FeedMatchDto }> = ({ match }) => {
  const t1 = match.teams[0] ?? { name: 'Home', shortName: 'HOM', logoUrl: null };
  const t2 = match.teams[1] ?? { name: 'Away', shortName: 'AWY', logoUrl: null };
  const s1 = match.scores.find((s) => s.inning.toLowerCase().startsWith(t1.name.toLowerCase())) ?? match.scores[0];
  const s2 = match.scores.find((s) => s.inning.toLowerCase().startsWith(t2.name.toLowerCase())) ?? (match.scores.length > 1 ? match.scores[1] : undefined);
  const isLive = match.statusCategory === 'LIVE';
  const isDemo = match.dataSource === 'DEMO';

  return (
    <Link
      to={`/match/${encodeURIComponent(match.id)}`}
      className={`group flex flex-col rounded-2xl border p-4 transition duration-150 focus-visible:outline-volt-400 ${
        isDemo
          ? 'border-volt-400/40 bg-stadium-900 hover:border-volt-400 hover:shadow-volt'
          : 'border-stadium-700/90 bg-stadium-900 hover:border-teal-400/60 hover:bg-stadium-850'
      }`}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 border-b border-stadium-800 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {isLive ? (
            <span className="broadcast-pill-live">
              <span className="h-1.5 w-1.5 rounded-full bg-signal-live animate-live-dot" />
              Live
            </span>
          ) : match.statusCategory === 'COMPLETED' ? (
            <span className="rounded-md bg-stadium-800 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Final
            </span>
          ) : (
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-inset ring-amber-400/30">
              Soon
            </span>
          )}
          <span className="truncate font-mono text-[10px] font-medium text-slate-400">{match.competition}</span>
        </div>

        <span className={isDemo ? 'broadcast-pill-demo shrink-0' : 'broadcast-pill-real shrink-0'}>
          {isDemo ? 'Demo Sim' : match.format}
        </span>
      </div>

      {/* Team Rows */}
      <div className="my-4 flex-1 space-y-3">
        {[
          { team: t1, score: s1, isWinner: match.winner === 'home' },
          { team: t2, score: s2, isWinner: match.winner === 'away' },
        ].map(({ team, score, isWinner }, idx) => (
          <div key={`${team.name}-${idx}`} className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <TeamCrest name={team.name} shortName={team.shortName} logoUrl={team.logoUrl} size="sm" />
              <span className={`truncate text-sm font-semibold ${isWinner ? 'text-volt-300' : 'text-white'}`}>
                {team.name}
              </span>
            </div>
            {score ? (
              <div className="shrink-0 text-right font-mono tabular-nums">
                <span className="text-sm font-bold text-white">
                  {score.runs}/{score.wickets}
                </span>
                <span className="ml-1.5 text-[11px] text-teal-300">({score.oversDisplay})</span>
              </div>
            ) : (
              <span className="shrink-0 font-mono text-[11px] text-slate-500">—</span>
            )}
          </div>
        ))}
      </div>

      {/* Status */}
      <p className={`line-clamp-1 text-xs font-semibold ${isLive ? 'text-volt-300' : 'text-slate-300'}`}>
        {match.statusText}
      </p>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-stadium-800 pt-2.5 text-[11px] text-slate-400">
        {match.statusCategory === 'UPCOMING' ? (
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <Calendar className="h-3 w-3 shrink-0 text-teal-400" aria-hidden="true" />
            {formatMatchDate(match.dateTimeGmt)}
          </span>
        ) : (
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-slate-500" aria-hidden="true" />
            {match.venue}
          </span>
        )}
        <span className={`inline-flex shrink-0 items-center gap-0.5 font-semibold transition group-hover:translate-x-0.5 ${isDemo ? 'text-volt-400' : 'text-teal-300'}`}>
          {isDemo && <Zap className="mr-0.5 h-3 w-3" aria-hidden="true" />}
          {isDemo ? 'Arena' : 'Centre'}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
};
