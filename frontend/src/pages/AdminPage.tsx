import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Play, Pause, RotateCcw, Zap, RefreshCw } from 'lucide-react';
import { adminApi, extractErrorMessage, matchApi } from '../services/api';
import type { AdminOverview } from '../types';

export const AdminPage: React.FC = () => {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await adminApi.overview();
      setOverview(data);
      setError(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin overview'));
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [load]);

  const runAction = async (action: 'ball' | 'pause' | 'resume' | 'reset') => {
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      if (action === 'ball') {
        const res = await matchApi.simulateBall('demo');
        setMessage(`Bowled seq #${res.ball.seq}: ${res.ball.description}`);
      } else {
        await adminApi.control('demo', action);
        setMessage(`Simulator action '${action}' executed.`);
      }
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Admin command failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="inline-flex items-center gap-2 font-display text-3xl font-extrabold uppercase tracking-wide text-ink">
            <ShieldCheck className="h-6 w-6 text-brand-600" />
            Admin Operations Console
          </h1>
          <p className="mt-1 text-xs text-muted">
            Protected by Spring Security <code className="font-mono font-semibold text-brand-700">hasRole('ADMIN')</code> on the server.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="btn-secondary text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {message}
        </div>
      )}

      {overview && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['WS Clients', overview.activeWebSocketClients],
              ['Users', overview.usersCount],
              ['Deliveries', overview.ballsCount],
              ['Predictions', overview.predictionsCount],
              ['Chat Msgs', overview.chatMessagesCount],
              ['Interval', `${overview.simulatorIntervalMs}ms`],
            ].map(([label, val]) => (
              <div key={String(label)} className="panel-surface p-4">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-ink">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel-surface space-y-4 p-5">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">Demo Simulator Controls</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => void runAction('ball')} className="btn-primary text-xs">
                  <Zap className="h-3.5 w-3.5" /> Bowl Next Ball
                </button>
                {overview.simulatorPaused ? (
                  <button type="button" disabled={busy} onClick={() => void runAction('resume')} className="btn-soft text-xs">
                    <Play className="h-3.5 w-3.5" /> Resume Auto-Sim
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => void runAction('pause')} className="btn-secondary text-xs">
                    <Pause className="h-3.5 w-3.5 text-amber-600" /> Pause Auto-Sim
                  </button>
                )}
                <button type="button" disabled={busy} onClick={() => void runAction('reset')} className="btn-secondary text-xs text-red-700 hover:bg-red-50">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
                </button>
              </div>
            </div>

            <div className="panel-surface space-y-3 p-5 text-xs">
              <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">Integrations Health</h2>
              <div className="flex justify-between border-b border-line pb-2">
                <span className="text-muted">Auto Simulator</span>
                <span className={overview.simulatorPaused ? 'font-mono font-bold text-amber-700' : 'font-mono font-bold text-emerald-700'}>
                  {overview.simulatorPaused ? 'PAUSED' : 'RUNNING'}
                </span>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <span className="text-muted">Gemini API</span>
                <span className={overview.geminiConfigured ? 'font-mono font-bold text-emerald-700' : 'font-mono font-bold text-amber-700'}>
                  {overview.geminiConfigured ? 'CONFIGURED' : 'FALLBACK MODE'}
                </span>
              </div>
              <div className="flex justify-between border-b border-line pb-2">
                <span className="text-muted">Redis Pub/Sub (G1)</span>
                <span className={overview.redisEnabled ? 'font-mono font-bold text-brand-700' : 'font-mono font-medium text-muted'}>
                  {overview.redisEnabled ? 'ENABLED' : 'SINGLE-NODE'}
                </span>
              </div>
              {overview.sportScore && (
                <>
                  <div className="flex justify-between border-b border-line pb-2">
                    <span className="text-muted">SportScore Feed</span>
                    <span className={overview.sportScore.available ? 'font-mono font-bold text-emerald-700' : 'font-mono font-bold text-amber-700'}>
                      {overview.sportScore.available ? 'CONNECTED' : overview.sportScore.enabled ? 'STANDBY' : 'DISABLED'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Cached Real Matches</span>
                    <span className="font-mono font-semibold text-ink">
                      {overview.sportScore.cachedMatches} ({overview.sportScore.cachedCompetitions} comps)
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
