import React, { useState } from 'react';

interface Props {
  name: string;
  shortName: string;
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const PALETTE = [
  'bg-teal-500/15 text-teal-200 border-teal-400/35',
  'bg-volt-400/15 text-volt-300 border-volt-400/35',
  'bg-sky-500/15 text-sky-200 border-sky-400/35',
  'bg-amber-500/15 text-amber-200 border-amber-400/35',
  'bg-rose-500/15 text-rose-200 border-rose-400/35',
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
        className={`${dims} shrink-0 rounded-xl border border-stadium-700 bg-white object-contain p-1`}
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
