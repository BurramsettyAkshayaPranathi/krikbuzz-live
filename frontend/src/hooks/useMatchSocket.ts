import { useEffect, useRef, useState } from 'react';
import { WS_BASE } from '../services/api';
import type { BallDto, ChatMessageDto, InningsSummaryDto, LeaderboardEntryDto } from '../types';

export type WsStatus = 'connecting' | 'live' | 'reconnecting' | 'disconnected';

interface UseMatchSocketOptions {
  matchId: string;
  initialSeq: number;
  onBall: (ball: BallDto, replayed: boolean) => void;
  onCommentary: (seq: number, text: string, source: string) => void;
  onChat: (msg: ChatMessageDto) => void;
  onLeaderboard: (entries: LeaderboardEntryDto[]) => void;
  onInningsSummary: (summary: InningsSummaryDto) => void;
  onMatchReset: () => void;
}

/**
 * Native WebSocket hook with exponential backoff reconnection and
 * guaranteed sequence-based replay (?matchId=<id>&since=<lastSeq>).
 */
export function useMatchSocket(opts: UseMatchSocketOptions) {
  const [status, setStatus] = useState<WsStatus>('connecting');
  const [lastSeq, setLastSeq] = useState<number>(opts.initialSeq);
  const [replayedCount, setReplayedCount] = useState<number>(0);

  const lastSeqRef = useRef<number>(opts.initialSeq);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  useEffect(() => {
    if (opts.initialSeq > lastSeqRef.current) {
      lastSeqRef.current = opts.initialSeq;
      setLastSeq(opts.initialSeq);
    }
  }, [opts.initialSeq]);

  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = (isReconnect: boolean) => {
      if (disposed) return;
      setStatus(isReconnect ? 'reconnecting' : 'connecting');

      const since = lastSeqRef.current;
      const url = `${WS_BASE}/ws?matchId=${encodeURIComponent(opts.matchId)}&since=${since}`;
      socket = new WebSocket(url);

      socket.onopen = () => {
        if (disposed) return;
        attempt = 0;
        setStatus('live');
      };

      socket.onmessage = (event) => {
        if (disposed) return;
        try {
          const data = JSON.parse(event.data as string) as Record<string, unknown>;
          const type = data.type as string | undefined;

          if (type === 'ball' && data.ball) {
            const seq = Number(data.seq);
            const replayed = Boolean(data.replayed);
            if (seq > lastSeqRef.current) {
              lastSeqRef.current = seq;
              setLastSeq(seq);
              if (replayed) {
                setReplayedCount((c) => c + 1);
              }
              optsRef.current.onBall(data.ball as BallDto, replayed);
            }
          } else if (type === 'commentary') {
            optsRef.current.onCommentary(
              Number(data.seq),
              String(data.text ?? ''),
              String(data.source ?? 'FALLBACK')
            );
          } else if (type === 'chat' && data.message) {
            optsRef.current.onChat(data.message as ChatMessageDto);
          } else if (type === 'leaderboard' && Array.isArray(data.leaderboard)) {
            optsRef.current.onLeaderboard(data.leaderboard as LeaderboardEntryDto[]);
          } else if (type === 'innings_summary') {
            optsRef.current.onInningsSummary({
              innings: Number(data.innings),
              summary: String(data.summary ?? ''),
              highlights: Array.isArray(data.highlights) ? (data.highlights as string[]) : [],
              source: String(data.source ?? 'FALLBACK'),
              createdAt: new Date().toISOString(),
            });
          } else if (type === 'match_reset') {
            lastSeqRef.current = 0;
            setLastSeq(0);
            optsRef.current.onMatchReset();
          }
        } catch {
          // Ignore malformed frames safely
        }
      };

      socket.onerror = () => {
        socket?.close();
      };

      socket.onclose = () => {
        if (disposed) return;
        setStatus('reconnecting');
        attempt += 1;
        const delay = Math.min(8000, 600 * Math.pow(1.6, attempt));
        reconnectTimer = window.setTimeout(() => connect(true), delay);
      };
    };

    connect(false);

    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (socket) socket.close();
      setStatus('disconnected');
    };
  }, [opts.matchId]);

  const forceReconnectTest = () => {
    setLastSeq(lastSeqRef.current);
  };

  return { status, lastSeq, replayedCount, forceReconnectTest };
}
