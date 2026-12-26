import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import type { WsStatus } from '../hooks/useMatchSocket';

export const ConnectionBadge: React.FC<{ status: WsStatus; lastSeq?: number }> = ({ status, lastSeq }) => {
  if (status === 'live') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/40 bg-teal-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-teal-200"
        role="status"
        aria-live="polite"
      >
        <span className="h-2 w-2 rounded-full bg-volt-400 animate-live-dot" aria-hidden="true" />
        <Wifi className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
        LIVE{typeof lastSeq === 'number' && lastSeq > 0 ? ` · #${lastSeq}` : ''}
      </span>
    );
  }
  if (status === 'reconnecting' || status === 'connecting') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-signal-warn/40 bg-signal-warn/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-200"
        role="status"
        aria-live="polite"
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        {status === 'reconnecting' ? 'RECONNECTING' : 'CONNECTING'}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-signal-wicket/40 bg-signal-wicket/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-rose-200"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
      OFFLINE
    </span>
  );
};
