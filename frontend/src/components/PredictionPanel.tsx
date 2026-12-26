import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { extractErrorMessage, predictionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { InningsDto, MatchSummaryDto, PredictionBucket, PredictionDto } from '../types';

const BUCKETS: { value: PredictionBucket; label: string; hint: string }[] = [
  { value: '0-5', label: '0–5', hint: 'Tight over' },
  { value: '6-10', label: '6–10', hint: 'Balanced' },
  { value: '11+', label: '11+', hint: 'Big over' },
];

interface Props {
  match: MatchSummaryDto;
  currentInnings: InningsDto | null;
  myPredictions: PredictionDto[];
  onPredicted: () => void;
}

export const PredictionPanel: React.FC<Props> = ({ match, currentInnings, myPredictions, onPredicted }) => {
  const { user } = useAuth();
  const legalBalls = currentInnings?.legalBalls ?? 0;
  const activeOver = Math.floor(legalBalls / 6) + 1;
  const suggestedOver = match.lastSeq === 0 && legalBalls === 0 ? 1 : Math.min(match.totalOvers, activeOver + 1);

  const [selectedOver, setSelectedOver] = useState<number>(suggestedOver);
  const [selectedBucket, setSelectedBucket] = useState<PredictionBucket>('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const targetOver = Math.max(suggestedOver, Math.min(match.totalOvers, selectedOver));
  const alreadyPredicted = myPredictions.find(
    (p) => p.innings === match.currentInnings && p.over === targetOver
  );
  const matchClosed = match.status === 'COMPLETED' || suggestedOver > match.totalOvers;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await predictionApi.place(match.id, match.currentInnings, targetOver, selectedBucket);
      setSuccess(`Locked ${selectedBucket} for Inn ${match.currentInnings}, Over ${targetOver}.`);
      onPredicted();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to submit prediction'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="panel-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-stadium-800 bg-stadium-850/70 px-4 py-3">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-white">
          <Target className="h-4 w-4 text-volt-400" aria-hidden="true" />
          Over Predictions
        </h2>
        <span className="font-mono text-[10px] text-teal-300">10 exact · 3 near</span>
      </div>

      <div className="space-y-4 p-4">
        {!user ? (
          <div className="rounded-xl border border-stadium-700 bg-stadium-950/70 p-4 text-center">
            <p className="text-xs text-slate-300">Log in to predict next-over runs and climb the live leaderboard.</p>
            <Link to="/login" className="btn-primary mt-3 px-4 py-2 text-xs">Log in to Predict</Link>
          </div>
        ) : matchClosed ? (
          <div className="flex items-center gap-2 rounded-xl border border-stadium-700 bg-stadium-950/70 p-3 text-xs text-slate-400">
            <Lock className="h-4 w-4 shrink-0" />
            Predictions are paused until the next innings or match cycle begins.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="pred-over" className="text-slate-400">
                Inn {match.currentInnings} · Next Open Over
              </label>
              <select
                id="pred-over"
                value={targetOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="rounded-lg border border-stadium-700 bg-stadium-950 px-2.5 py-1 font-mono text-xs text-white focus:border-volt-400 focus:outline-none"
              >
                {Array.from({ length: Math.max(0, match.totalOvers - suggestedOver + 1) }, (_, idx) => suggestedOver + idx).map(
                  (ov) => (
                    <option key={ov} value={ov}>Over {ov}</option>
                  )
                )}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Runs bucket prediction">
              {BUCKETS.map((b) => {
                const active = selectedBucket === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedBucket(b.value)}
                    className={`rounded-xl border px-2 py-2.5 text-center transition ${
                      active
                        ? 'border-volt-400 bg-volt-400/15 text-volt-300 shadow-volt'
                        : 'border-stadium-700 bg-stadium-950 text-slate-300 hover:border-stadium-600'
                    }`}
                  >
                    <div className="font-mono text-sm font-bold">{b.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">{b.hint}</div>
                  </button>
                );
              })}
            </div>

            {alreadyPredicted ? (
              <div className="flex items-center gap-2 rounded-xl border border-teal-400/35 bg-teal-500/10 px-3 py-2 text-xs text-teal-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-300" />
                Locked <strong className="font-mono">{alreadyPredicted.bucket}</strong> for Over {targetOver}. Awaiting result.
              </div>
            ) : (
              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 text-xs">
                {submitting ? 'Locking pick…' : `Lock ${selectedBucket} for Over ${targetOver}`}
              </button>
            )}

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-signal-wicket/40 bg-signal-wicket/10 px-3 py-2 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div role="status" className="flex items-center gap-2 rounded-xl border border-volt-400/40 bg-volt-400/10 px-3 py-2 text-xs text-volt-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {success}
              </div>
            )}
          </form>
        )}

        {myPredictions.length > 0 && (
          <div className="border-t border-stadium-800 pt-3">
            <h3 className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">Your Picks</h3>
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {myPredictions.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-stadium-800 bg-stadium-950/80 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono text-slate-300">
                    I{p.innings}·Ov{p.over} → <strong className="text-white">{p.bucket}</strong>
                  </span>
                  {p.scored ? (
                    <span
                      className={`font-mono font-bold ${
                        p.pointsAwarded === 10
                          ? 'text-volt-400'
                          : p.pointsAwarded === 3
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {p.actualRuns}r ({p.actualBucket}) · +{p.pointsAwarded}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-teal-300">Pending</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
