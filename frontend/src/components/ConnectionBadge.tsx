import React from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import type { WsStatus } from '../hooks/useMatchSocket';

export const ConnectionBadge: React.FC<{ status: WsStatus; lastSeq?: number }> = ({ status, lastSeq }) => {
  if (status === 'live') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-700"
        role="status"
        aria-live="polite"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-600 animate-live-dot" aria-hidden="true" />
        <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
        LIVE{typeof lastSeq === 'number' && lastSeq > 0 ? ` · #${lastSeq}` : ''}
      </span>
    );
  }
  if (status === 'reconnecting' || status === 'connecting') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-800"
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
      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-red-700"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
      OFFLINE
    </span>
  );
};
