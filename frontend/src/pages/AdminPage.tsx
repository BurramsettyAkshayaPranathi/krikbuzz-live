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
          <h1 className="inline-flex items-center gap-2 text-2xl font-bold text-white">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            Admin Operations Console
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Protected by Spring Security <code className="font-mono text-emerald-400">hasRole('ADMIN')</code> on the server.
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="btn-secondary text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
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
                <div className="text-[11px] uppercase tracking-wider text-slate-400">{label}</div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel-surface space-y-4 p-5">
              <h2 className="text-sm font-semibold text-white">Demo Match Simulator Controls</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => void runAction('ball')} className="btn-primary text-xs">
                  <Zap className="h-3.5 w-3.5" /> Bowl Next Ball Now
                </button>
                {overview.simulatorPaused ? (
                  <button type="button" disabled={busy} onClick={() => void runAction('resume')} className="btn-secondary text-xs">
                    <Play className="h-3.5 w-3.5 text-emerald-400" /> Resume Auto-Sim
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => void runAction('pause')} className="btn-secondary text-xs">
                    <Pause className="h-3.5 w-3.5 text-amber-400" /> Pause Auto-Sim
                  </button>
                )}
                <button type="button" disabled={busy} onClick={() => void runAction('reset')} className="btn-secondary text-xs text-rose-300">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Match #demo
                </button>
              </div>
            </div>

            <div className="panel-surface space-y-3 p-5 text-xs">
              <h2 className="text-sm font-semibold text-white">Service Health &amp; Integrations</h2>
              <div className="flex justify-between border-b border-pitch-800 pb-2">
                <span className="text-slate-400">Auto Simulator</span>
                <span className={overview.simulatorPaused ? 'text-amber-300 font-mono' : 'text-emerald-400 font-mono'}>
                  {overview.simulatorPaused ? 'PAUSED' : 'RUNNING'}
                </span>
              </div>
              <div className="flex justify-between border-b border-pitch-800 pb-2">
                <span className="text-slate-400">Gemini API Key</span>
                <span className={overview.geminiConfigured ? 'text-emerald-400 font-mono' : 'text-amber-300 font-mono'}>
                  {overview.geminiConfigured ? 'CONFIGURED' : 'FALLBACK MODE'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Redis Pub/Sub (G1)</span>
                <span className={overview.redisEnabled ? 'text-emerald-400 font-mono' : 'text-slate-400 font-mono'}>
                  {overview.redisEnabled ? 'ENABLED' : 'SINGLE-NODE'}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
