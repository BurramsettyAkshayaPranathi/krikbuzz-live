import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { chatApi, extractErrorMessage, matchApi, predictionApi } from '../services/api';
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
import type {
  BallDto,
  ChatMessageDto,
  InningsSummaryDto,
  LeaderboardEntryDto,
  MatchDetailDto,
  PredictionDto,
} from '../types';

type LeftTab = 'feed' | 'scorecard' | 'analytics';

export const MatchCentrePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const matchId = id || 'demo';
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
  const [leftTab, setLeftTab] = useState<LeftTab>('feed');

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
      // Keep stale leaderboard on transient error
    }
  }, [matchId]);

  const refreshMatchDetail = useCallback(async () => {
    try {
      const d = await matchApi.getDetail(matchId);
      setDetail(d);
      setSummaries(d.summaries);
    } catch {
      // Keep live state on transient error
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

      // Sync scoreboard & scorecard cleanly from authoritative server state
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
        <div className="panel-surface h-44 animate-pulse bg-pitch-900" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="panel-surface h-96 animate-pulse lg:col-span-8" />
          <div className="panel-surface h-96 animate-pulse lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="panel-surface space-y-4 p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="text-lg font-bold text-white">Failed to load match</h1>
          <p className="text-sm text-slate-400">{error}</p>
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
      {replayedCount > 0 && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-300" role="status">
          Reconnection replay active: recovered <strong>{replayedCount}</strong> missed ball(s) in exact ascending sequence.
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
        {/* Left main stream */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="flex gap-1.5 border-b border-pitch-800 pb-2" role="tablist" aria-label="Match view tabs">
            {(
              [
                ['feed', 'Live Commentary'],
                ['scorecard', 'Scorecard'],
                ['analytics', 'Run Chart'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={leftTab === key}
                onClick={() => setLeftTab(key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  leftTab === key
                    ? 'bg-emerald-500 text-pitch-950'
                    : 'text-slate-300 hover:bg-pitch-850 hover:text-white'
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

        {/* Right interactive engagement rail */}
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
