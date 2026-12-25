import React from 'react';
import { ballChipStyle } from '../utils/format';

export const BallChip: React.FC<{ label: string; wicket?: boolean; size?: 'sm' | 'md' }> = ({
  label,
  wicket = false,
  size = 'md',
}) => {
  const dims = size === 'sm' ? 'min-w-[26px] h-6 text-[11px] px-1.5' : 'min-w-[34px] h-8 text-xs px-2';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-mono font-semibold tabular-nums ${dims} ${ballChipStyle(
        label,
        wicket
      )}`}
    >
      {label}
    </span>
  );
};
