import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Radio, ShieldCheck, Target, MessageSquare, Sparkles, RefreshCw } from 'lucide-react';
import { matchApi } from '../services/api';
import type { MatchSummaryDto } from '../types';

export const LandingPage: React.FC = () => {
  const [matches, setMatches] = useState<MatchSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    matchApi
      .listMatches()
      .then(setMatches)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const demo = matches.find((m) => m.id === 'demo') || matches[0];
  const activeInn = demo?.innings.find((i) => i.inningsNumber === demo.currentInnings) || demo?.innings[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-live-dot" />
            Live T20 Match Centre · Real-Time WebSocket
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Every Ball. Every Moment. <span className="text-emerald-400">Every Fan.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Sub-second ball-by-ball updates with race-free sequence replay, over predictions and live leaderboards,
            AI-moderated fan chat, and grounded Gemini match Q&amp;A backed strictly by PostgreSQL.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link to="/match/demo" className="btn-primary px-6 py-3 text-sm">
              Enter Live Match Centre
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/signup" className="btn-secondary px-6 py-3 text-sm">
              Create Fan Account
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="panel-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-pitch-800 bg-pitch-850 px-5 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Featured Live Match
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                <Radio className="h-3.5 w-3.5 text-emerald-400 animate-live-dot" />
                {demo?.status ?? 'LIVE'}
              </span>
            </div>

            {loading ? (
              <div className="space-y-3 p-6">
                <div className="h-5 w-40 animate-pulse rounded bg-pitch-800" />
                <div className="h-10 w-56 animate-pulse rounded bg-pitch-800" />
                <div className="h-4 w-full animate-pulse rounded bg-pitch-800" />
              </div>
            ) : demo ? (
              <div className="space-y-4 p-6">
                <div>
                  <h2 className="text-lg font-bold text-white">{demo.title}</h2>
                  <p className="text-xs text-slate-400">{demo.seriesName} · {demo.venue}</p>
                </div>

                <div className="rounded-lg border border-pitch-800 bg-pitch-950 p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono text-sm font-bold text-slate-300">
                      {activeInn?.battingTeam ?? demo.teamA}
                    </span>
                    <span className="font-mono text-xs text-emerald-400">
                      RR {activeInn ? activeInn.runRate.toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="font-mono text-3xl font-bold tabular-nums text-white">
                      {activeInn ? `${activeInn.totalRuns}/${activeInn.wickets}` : '0/0'}
                    </span>
                    <span className="font-mono text-sm text-slate-400">
                      ({activeInn?.oversDisplay ?? '0.0'} / {demo.totalOvers} ov)
                    </span>
                  </div>
                </div>

                <Link to={`/match/${demo.id}`} className="btn-primary w-full py-2.5 text-xs">
                  Open Live Scoreboard, Chat &amp; Predictions
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="p-6 text-sm text-slate-400">
                Connecting to the live backend… Start Spring Boot to view the live feed.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Platform capabilities">
        {[
          {
            icon: RefreshCw,
            title: 'Race-Free Replay',
            desc: 'Reconnect with your last sequence number and receive every missed ball in exact order before live frames.',
          },
          {
            icon: Target,
            title: 'Over Predictions',
            desc: 'Predict 0–5, 6–10, or 11+ before each over starts. Automatic locking, atomic scoring, live leaderboard.',
          },
          {
            icon: MessageSquare,
            title: 'Moderated Fan Chat',
            desc: 'Real-time match rooms with sliding-window rate limits (5 per 10s) and AI moderation returning HTTP 422.',
          },
          {
            icon: Sparkles,
            title: 'Grounded Gemini AI',
            desc: 'Async one-line ball commentary and DB-grounded Ask the Match that refuses unsupported questions.',
          },
        ].map((f) => (
          <div key={f.title} className="panel-surface p-5">
            <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <f.icon className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-white">{f.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{f.desc}</p>
          </div>
        ))}
      </section>

      <section className="mt-10 panel-surface flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-400">
        <div className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Role-based JWT auth · Supabase PostgreSQL source of truth · PWA offline scorecard</span>
        </div>
        <Link to="/match/demo" className="font-semibold text-emerald-400 hover:text-emerald-300">
          Launch Match #demo →
        </Link>
      </section>
    </div>
  );
};
