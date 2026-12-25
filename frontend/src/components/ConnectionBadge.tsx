import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import type { WsStatus } from '../hooks/useMatchSocket';

export const ConnectionBadge: React.FC<{ status: WsStatus; lastSeq?: number }> = ({ status, lastSeq }) => {
  if (status === 'live') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300"
        role="status"
        aria-live="polite"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-live-dot" aria-hidden="true" />
        <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
        LIVE{typeof lastSeq === 'number' && lastSeq > 0 ? ` · #${lastSeq}` : ''}
      </span>
    );
  }
  if (status === 'reconnecting' || status === 'connecting') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300"
        role="status"
        aria-live="polite"
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        {status === 'reconnecting' ? 'Reconnecting…' : 'Connecting…'}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
      Offline
    </span>
  );
};
