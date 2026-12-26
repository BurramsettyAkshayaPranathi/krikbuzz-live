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
      <div className="flex items-center justify-between border-b border-line bg-soft/60 px-4 py-3">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-ink">
          <Target className="h-4 w-4 text-brand-600" aria-hidden="true" />
          Over Predictions
        </h2>
        <span className="font-mono text-[10px] font-semibold text-brand-700">10 exact · 3 near</span>
      </div>

      <div className="space-y-4 p-4">
        {!user ? (
          <div className="rounded-xl border border-line bg-canvas p-4 text-center">
            <p className="text-xs text-muted">Log in to predict next-over runs and climb the live leaderboard.</p>
            <Link to="/login" className="btn-primary mt-3 px-4 py-2 text-xs">Log in to Predict</Link>
          </div>
        ) : matchClosed ? (
          <div className="flex items-center gap-2 rounded-xl border border-line bg-canvas p-3 text-xs text-muted">
            <Lock className="h-4 w-4 shrink-0" />
            Predictions are paused until the next innings or match cycle begins.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="pred-over" className="font-medium text-muted">
                Inn {match.currentInnings} · Next Open Over
              </label>
              <select
                id="pred-over"
                value={targetOver}
                onChange={(e) => setSelectedOver(Number(e.target.value))}
                className="rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-ink focus:border-brand-600 focus:outline-none"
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
                        ? 'border-brand-600 bg-brand-600 text-white shadow-brand'
                        : 'border-line bg-canvas text-ink hover:border-brand-300'
                    }`}
                  >
                    <div className="font-mono text-sm font-bold">{b.label}</div>
                    <div className={`mt-0.5 text-[10px] ${active ? 'text-brand-100' : 'text-muted'}`}>{b.hint}</div>
                  </button>
                );
              })}
            </div>

            {alreadyPredicted ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                Locked <strong className="font-mono">{alreadyPredicted.bucket}</strong> for Over {targetOver}. Awaiting result.
              </div>
            ) : (
              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 text-xs">
                {submitting ? 'Locking pick…' : `Lock ${selectedBucket} for Over ${targetOver}`}
              </button>
            )}

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {success}
              </div>
            )}
          </form>
        )}

        {myPredictions.length > 0 && (
          <div className="border-t border-line pt-3">
            <h3 className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-muted">Your Picks</h3>
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {myPredictions.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs"
                >
                  <span className="font-mono text-muted">
                    I{p.innings}·Ov{p.over} → <strong className="text-ink">{p.bucket}</strong>
                  </span>
                  {p.scored ? (
                    <span
                      className={`font-mono font-bold ${
                        p.pointsAwarded === 10
                          ? 'text-emerald-700'
                          : p.pointsAwarded === 3
                          ? 'text-amber-700'
                          : 'text-muted'
                      }`}
                    >
                      {p.actualRuns}r ({p.actualBucket}) · +{p.pointsAwarded}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] font-semibold uppercase text-brand-600">Pending</span>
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
