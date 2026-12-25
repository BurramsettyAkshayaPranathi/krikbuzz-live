import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { extractErrorMessage, predictionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { InningsDto, MatchSummaryDto, PredictionBucket, PredictionDto } from '../types';

const BUCKETS: { value: PredictionBucket; label: string; hint: string }[] = [
  { value: '0-5', label: '0–5 runs', hint: 'Tight over' },
  { value: '6-10', label: '6–10 runs', hint: 'Balanced over' },
  { value: '11+', label: '11+ runs', hint: 'Big over' },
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
  // Next unlocked over is always activeOver + 1 once match started (or Over 1 before any ball)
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
      setSuccess(`Locked prediction ${selectedBucket} for Inn ${match.currentInnings}, Over ${targetOver}!`);
      onPredicted();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to submit prediction'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="panel-surface flex flex-col">
      <div className="flex items-center justify-between border-b border-pitch-800 px-4 py-3">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-white">
          <Target className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          Over Predictions
        </h2>
        <span className="text-[11px] text-slate-400">10 pts exact · 3 pts adjacent</span>
      </div>

      <div className="space-y-4 p-4">
        {!user ? (
          <div className="rounded-lg border border-pitch-700 bg-pitch-950/60 p-4 text-center">
            <p className="text-sm text-slate-300">Log in to predict runs for the next over and climb the leaderboard.</p>
            <Link to="/login" className="btn-primary mt-3 px-4 py-2 text-xs">Log in to Predict</Link>
          </div>
        ) : matchClosed ? (
          <div className="flex items-center gap-2 rounded-lg border border-pitch-700 bg-pitch-950/60 p-3 text-xs text-slate-400">
            <Lock className="h-4 w-4 shrink-0" />
            Predictions are paused until the next innings/match starts.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="pred-over" className="text-slate-400">
                Innings {match.currentInnings} · Target Over
              </label>
              <select
                id="pred-over"
                value={targetOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="rounded-md border border-pitch-700 bg-pitch-950 px-2.5 py-1 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              >
                {Array.from({ length: Math.max(0, match.totalOvers - suggestedOver + 1) }, (_, idx) => suggestedOver + idx).map(
                  (ov) => (
                    <option key={ov} value={ov}>
                      Over {ov}
                    </option>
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
                    className={`rounded-lg border px-2 py-2.5 text-center transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-pitch-700 bg-pitch-950 text-slate-300 hover:border-pitch-600'
                    }`}
                  >
                    <div className="font-mono text-xs font-bold">{b.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">{b.hint}</div>
                  </button>
                );
              })}
            </div>

            {alreadyPredicted ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Predicted <strong className="font-mono">{alreadyPredicted.bucket}</strong> for Over {targetOver}. Awaiting result.
              </div>
            ) : (
              <button type="submit" disabled={submitting} className="btn-primary w-full py-2 text-xs">
                {submitting ? 'Submitting…' : `Lock Prediction (${selectedBucket}) for Over ${targetOver}`}
              </button>
            )}

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {success}
              </div>
            )}
          </form>
        )}

        {myPredictions.length > 0 && (
          <div className="border-t border-pitch-800 pt-3">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Your Recent Picks
            </h3>
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {myPredictions.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-md border border-pitch-800 bg-pitch-950/70 px-2.5 py-1.5 text-xs"
                >
                  <span className="font-mono text-slate-300">
                    Inn {p.innings} · Ov {p.over} → <strong className="text-white">{p.bucket}</strong>
                  </span>
                  {p.scored ? (
                    <span
                      className={`font-mono font-semibold ${
                        p.pointsAwarded === 10
                          ? 'text-emerald-400'
                          : p.pointsAwarded === 3
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {p.actualRuns}r ({p.actualBucket}) · +{p.pointsAwarded}
                    </span>
                  ) : (
                    <span className="text-[11px] text-sky-400">Pending</span>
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
