import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Info, MapPin, RefreshCw, ShieldCheck } from 'lucide-react';
import { chatApi, extractErrorMessage, feedApi, matchApi, predictionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { useWicketNotifications } from '../hooks/useNotifications';
import { ScoreboardHeader } from '../components/ScoreboardHeader';
import { LiveFeedPanel } from '../components/LiveFeedPanel';
import { ScorecardTable } from '../components/ScorecardTable';
import { RunRateChart } from '../components/RunRateChart';
import { PredictionPanel } from '../components/PredictionPanel';
import { LeaderboardPanel } from '../components/LeaderboardPanel';
import { ChatPanel } from '../components/ChatPanel';
import { AskMatchPanel } from '../components/AskMatchPanel';
import { InningsSummaryBanner } from '../components/InningsSummaryBanner';
import { TeamCrest } from '../components/TeamCrest';
import type {
  BallDto,
  ChatMessageDto,
  FeedMatchDetailResponse,
  InningsSummaryDto,
  LeaderboardEntryDto,
  MatchDetailDto,
  PredictionDto,
} from '../types';

type DemoTab = 'feed' | 'scorecard' | 'analytics';
type RealTab = 'scorecard' | 'chat' | 'ask';

const DemoMatchCentre: React.FC<{ matchId: string }> = ({ matchId }) => {
  const { user } = useAuth();
  const { supported: alertsSupported, enabled: alertsEnabled, toggle: toggleAlerts, notifyWicket } = useWicketNotifications();

  const [detail, setDetail] = useState<MatchDetailDto | null>(null);
  const [balls, setBalls] = useState<BallDto[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageDto[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryDto[]>([]);
  const [myPredictions, setMyPredictions] = useState<PredictionDto[]>([]);
  const [summaries, setSummaries] = useState<InningsSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<DemoTab>('feed');

  const loadAll = useCallback(async () => {
    try {
      const [d, chat, lb] = await Promise.all([
        matchApi.getDetail(matchId),
        chatApi.history(matchId),
        predictionApi.getLeaderboard(matchId),
      ]);
      setDetail(d);
      setBalls(d.recentBalls);
      setSummaries(d.summaries);
      setChatMessages(chat);
      setLeaderboard(lb.leaderboard);
      setMyPredictions(lb.myPredictions);
      setError(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load match data'));
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    setLoading(true);
    void loadAll();
  }, [loadAll]);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const lb = await predictionApi.getLeaderboard(matchId);
      setLeaderboard(lb.leaderboard);
      setMyPredictions(lb.myPredictions);
    } catch {
      // keep previous standings
    }
  }, [matchId]);

  const refreshMatchDetail = useCallback(async () => {
    try {
      const d = await matchApi.getDetail(matchId);
      setDetail(d);
      setSummaries(d.summaries);
    } catch {
      // keep live frame state
    }
  }, [matchId]);

  const handleBall = useCallback(
    (ball: BallDto, replayed: boolean) => {
      setBalls((prev) => {
        if (prev.some((b) => b.seq === ball.seq)) return prev;
        return [ball, ...prev].sort((a, b) => b.seq - a.seq).slice(0, 60);
      });

      if (!replayed && ball.wicket) {
        notifyWicket(
          `WICKET! ${ball.battingTeam} ${ball.scoreRuns}/${ball.scoreWickets}`,
          `${ball.dismissedBatter ?? ball.batterName} out off ${ball.bowlerName} (${ball.oversDisplay} ov)`
        );
      }
      void refreshMatchDetail();
      if (ball.legalBall && ball.legalBallsTotal % 6 === 0) {
        void refreshLeaderboard();
      }
    },
    [notifyWicket, refreshLeaderboard, refreshMatchDetail]
  );

  const handleCommentary = useCallback((seq: number, text: string, source: string) => {
    setBalls((prev) =>
      prev.map((b) => (b.seq === seq ? { ...b, commentary: text, commentarySource: source } : b))
    );
  }, []);

  const handleChat = useCallback((msg: ChatMessageDto) => {
    setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  const handleLeaderboard = useCallback(
    (entries: LeaderboardEntryDto[]) => {
      setLeaderboard(entries);
      if (user) void refreshLeaderboard();
    },
    [refreshLeaderboard, user]
  );

  const handleInningsSummary = useCallback((summary: InningsSummaryDto) => {
    setSummaries((prev) => {
      const rest = prev.filter((s) => s.innings !== summary.innings);
      return [...rest, summary].sort((a, b) => a.innings - b.innings);
    });
  }, []);

  const handleMatchReset = useCallback(() => {
    setBalls([]);
    setSummaries([]);
    setLeaderboard([]);
    setMyPredictions([]);
    void loadAll();
  }, [loadAll]);

  const { status: wsStatus, lastSeq, replayedCount } = useMatchSocket({
    matchId,
    initialSeq: detail?.match.lastSeq ?? 0,
    onBall: handleBall,
    onCommentary: handleCommentary,
    onChat: handleChat,
    onLeaderboard: handleLeaderboard,
    onInningsSummary: handleInningsSummary,
    onMatchReset: handleMatchReset,
  });

  if (loading && !detail) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6">
        <div className="panel-surface h-52 animate-pulse bg-soft/60" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="panel-surface h-96 animate-pulse bg-soft/60 lg:col-span-8" />
          <div className="panel-surface h-96 animate-pulse bg-soft/60 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="panel-surface space-y-4 p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="text-lg font-bold text-ink">Failed to load match</h1>
          <p className="text-sm text-muted">{error}</p>
          <button type="button" onClick={() => void loadAll()} className="btn-primary">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  const currentInnings =
    detail.match.innings.find((i) => i.inningsNumber === detail.match.currentInnings) ??
    detail.match.innings[0] ??
    null;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link to="/" className="inline-flex items-center gap-1.5 font-medium text-muted transition hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> All Matches
        </Link>
        <span className="broadcast-pill-demo">Demo Arena · Live WS Sequence Replay</span>
      </div>

      {replayedCount > 0 && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs text-brand-800" role="status">
          Reconnection replay recovered <strong>{replayedCount}</strong> missed ball(s) in exact ascending sequence.
        </div>
      )}

      <ScoreboardHeader
        match={detail.match}
        currentInnings={currentInnings}
        recentBalls={balls}
        wsStatus={wsStatus}
        lastSeq={lastSeq}
        alertsSupported={alertsSupported}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={() => void toggleAlerts()}
      />

      <InningsSummaryBanner summaries={summaries} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="flex gap-1.5 border-b border-line pb-2.5" role="tablist" aria-label="Match view tabs">
            {(
              [
                ['feed', 'Commentary'],
                ['scorecard', 'Scorecard'],
                ['analytics', 'Overs Chart'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={leftTab === key}
                onClick={() => setLeftTab(key)}
                className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  leftTab === key
                    ? 'bg-brand-600 text-white shadow-brand'
                    : 'text-muted hover:bg-soft hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {leftTab === 'feed' && <LiveFeedPanel balls={balls} />}
          {leftTab === 'scorecard' && (
            <ScorecardTable
              innings={detail.match.innings}
              battingCard={detail.battingCard}
              bowlingCard={detail.bowlingCard}
            />
          )}
          {leftTab === 'analytics' && <RunRateChart data={detail.overProgression} />}

          <AskMatchPanel matchId={matchId} />
        </div>

        <div className="space-y-5 lg:col-span-5 xl:col-span-4">
          <PredictionPanel
            match={detail.match}
            currentInnings={currentInnings}
            myPredictions={myPredictions}
            onPredicted={() => void refreshLeaderboard()}
          />
          <LeaderboardPanel entries={leaderboard} currentUserId={user?.id} />
          <ChatPanel matchId={matchId} messages={chatMessages} onSent={handleChat} />
        </div>
      </div>
    </div>
  );
};

const RealMatchCentre: React.FC<{ matchId: string }> = ({ matchId }) => {
  const [data, setData] = useState<FeedMatchDetailResponse | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageDto[]>([]);
  const [selectedInning, setSelectedInning] = useState(0);
  const [activeTab, setActiveTab] = useState<RealTab>('scorecard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const detail = await feedApi.matchDetail(matchId);
      setData(detail);
      if (detail.match) {
        chatApi.history(matchId).then(setChatMessages).catch(() => setChatMessages([]));
      }
      if (!detail.match && detail.bbbNotice) {
        setError(detail.bbbNotice);
      }
    } catch (err) {
      if (!silent) setError(extractErrorMessage(err, 'Failed to fetch verified match details from SportScore.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    void load(false);
    const timer = window.setInterval(() => void load(true), 45_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const handleChat = useCallback((msg: ChatMessageDto) => {
    setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <div className="panel-surface h-52 animate-pulse bg-soft/60" />
        <div className="panel-surface h-96 animate-pulse bg-soft/60" />
      </div>
    );
  }

  if (error || !data?.match) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="panel-surface space-y-4 p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="text-lg font-bold text-ink">Real Match Unavailable</h1>
          <p className="text-sm text-muted">{error || 'Match not found on SportScore.'}</p>
          <div className="flex justify-center gap-2">
            <Link to="/" className="btn-secondary text-xs">All Matches</Link>
            <button type="button" onClick={() => void load(false)} className="btn-primary text-xs">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const m = data.match;
  const inn = data.scorecard[selectedInning] ?? data.scorecard[0];

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link to="/" className="inline-flex items-center gap-1.5 font-medium text-muted transition hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> All Matches
        </Link>
        <div className="flex items-center gap-2">
          <span className="broadcast-pill-real">Real Match · SportScore</span>
          <button type="button" onClick={() => void load(false)} className="btn-secondary px-3 py-1.5 text-xs">
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <section className="panel-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft/70 px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-muted">
            <span className={m.statusCategory === 'LIVE' ? 'broadcast-pill-live' : 'rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-muted ring-1 ring-inset ring-line'}>
              {m.statusCategory === 'LIVE' && <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-live-dot" />}
              {m.statusCategory}
            </span>
            <span className="font-semibold text-ink">{m.competition}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-brand-600" /> {m.venue}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" /> No Simulated Data
          </span>
        </div>

        <div className="space-y-4 p-6">
          <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
            {m.title}
          </h1>

          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((idx) => {
              const team = m.teams[idx];
              if (!team) return null;
              const score =
                m.scores.find((s) => s.inning.toLowerCase().startsWith(team.name.toLowerCase())) ??
                (m.scores.length > idx ? m.scores[idx] : undefined);
              return (
                <div key={team.name} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-canvas px-4 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <TeamCrest name={team.name} shortName={team.shortName} logoUrl={team.logoUrl} size="lg" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-ink">{team.name}</div>
                      <div className="font-mono text-[11px] uppercase text-muted">{team.shortName}</div>
                    </div>
                  </div>
                  {score ? (
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-3xl font-extrabold text-ink">{score.runs}/{score.wickets}</div>
                      <div className="text-[11px] font-bold text-brand-600">{score.oversDisplay} ov</div>
                    </div>
                  ) : (
                    <span className="font-mono text-xs text-muted">—</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-brand-700">{m.statusText}</p>
            <a
              href="https://sportscore.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[11px] font-semibold text-brand-600 hover:underline"
            >
              Powered by SportScore ↗
            </a>
          </div>
        </div>
      </section>

      <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-soft/75 px-4 py-3 text-xs text-muted" role="note">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-ink">Delivery-level feed:</strong> {data.bbbNotice}
        </p>
      </div>

      <div className="flex gap-1.5 border-b border-line pb-2.5" role="tablist">
        {(
          [
            ['scorecard', 'Scorecard'],
            ['chat', 'Fan Arena'],
            ['ask', 'Ask Match AI'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              activeTab === key ? 'bg-brand-600 text-white shadow-brand' : 'text-muted hover:bg-soft hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'scorecard' && (
        <div className="panel-surface overflow-hidden">
          {!data.scorecardAvailable || !inn ? (
            <div className="p-10 text-center text-sm text-muted">
              SportScore has not published batting and bowling scorecards for this fixture yet.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-soft/60 px-5 py-3">
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                  {inn.inning} Scorecard
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {data.scorecard.map((s, idx) => (
                    <button
                      key={s.inningNumber}
                      type="button"
                      onClick={() => setSelectedInning(idx)}
                      className={`rounded-lg px-3 py-1 font-mono text-xs font-bold transition ${
                        selectedInning === idx ? 'bg-brand-600 text-white shadow-brand' : 'border border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      Inn {s.inningNumber} ({s.totalRuns})
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas font-mono text-[10px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-5 py-2.5">Batter</th>
                      <th className="px-2 py-2.5 text-right">R</th>
                      <th className="px-2 py-2.5 text-right">B</th>
                      <th className="px-2 py-2.5 text-right">4s</th>
                      <th className="px-2 py-2.5 text-right">6s</th>
                      <th className="px-5 py-2.5 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {inn.batting.map((b, i) => (
                      <tr key={`${b.name}-${i}`} className="hover:bg-canvas">
                        <td className="px-5 py-2.5">
                          <div className="font-semibold text-ink">{b.name}{!b.out ? '*' : ''}</div>
                          <div className="text-[11px] text-muted">{b.dismissalText}</div>
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-ink">{b.runs}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{b.balls}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-sky-700">{b.fours}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-brand-700">{b.sixes}</td>
                        <td className="px-5 py-2.5 text-right font-mono font-semibold tabular-nums text-ink">{b.strikeRate.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-y border-line bg-soft/60 px-5 py-2.5 font-mono text-xs text-muted">
                <span>Extras: <strong className="text-ink">{inn.extras}</strong></span>
                <span className="font-bold text-brand-700">Total: {inn.totalRuns} ({inn.totalBalls} balls)</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas font-mono text-[10px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-5 py-2.5">Bowler</th>
                      <th className="px-2 py-2.5 text-right">O</th>
                      <th className="px-2 py-2.5 text-right">M</th>
                      <th className="px-2 py-2.5 text-right">R</th>
                      <th className="px-2 py-2.5 text-right">W</th>
                      <th className="px-5 py-2.5 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {inn.bowling.map((bw, i) => (
                      <tr key={`${bw.name}-${i}`} className="hover:bg-canvas">
                        <td className="px-5 py-2.5 font-semibold text-ink">{bw.name}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{bw.oversDisplay}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{bw.maidens}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted">{bw.runs}</td>
                        <td className="px-2 py-2.5 text-right font-mono font-bold tabular-nums text-brand-700">{bw.wickets}</td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-ink">{bw.economy.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'chat' && <ChatPanel matchId={matchId} messages={chatMessages} onSent={handleChat} />}
      {activeTab === 'ask' && <AskMatchPanel matchId={matchId} />}
    </div>
  );
};

export const MatchCentrePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const matchId = id || 'demo';
  return matchId === 'demo' ? <DemoMatchCentre matchId="demo" /> : <RealMatchCentre matchId={matchId} />;
};
