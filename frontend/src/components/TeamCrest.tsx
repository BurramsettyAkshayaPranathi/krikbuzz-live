import React, { useState } from 'react';

interface Props {
  name: string;
  shortName: string;
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const PALETTE = [
  'bg-brand-50 text-brand-700 border-brand-200',
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-amber-50 text-amber-800 border-amber-200',
  'bg-rose-50 text-rose-700 border-rose-200',
];

function colorFor(code: string): string {
  let sum = 0;
  for (let i = 0; i < code.length; i++) sum += code.charCodeAt(i);
  return PALETTE[sum % PALETTE.length];
}

export const TeamCrest: React.FC<Props> = ({ name, shortName, logoUrl, size = 'md' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const dims = size === 'sm' ? 'h-8 w-8 text-[11px]' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-10 w-10 text-xs';
  const code = (shortName || name.slice(0, 3)).slice(0, 3).toUpperCase();

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        onError={() => setImgFailed(true)}
        className={`${dims} shrink-0 rounded-xl border border-line bg-surface object-contain p-1`}
        loading="lazy"
      />
    );
  }

  return (
    <span
      className={`${dims} ${colorFor(code)} inline-flex shrink-0 items-center justify-center rounded-xl border font-display font-extrabold tracking-wider`}
      aria-hidden="true"
    >
      {code}
    </span>
  );
};
