export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export function ballChipStyle(label: string, wicket: boolean): string {
  if (wicket) return 'bg-rose-500/20 text-rose-300 border-rose-500/50';
  if (label === '6') return 'bg-emerald-500 text-pitch-950 border-emerald-400 font-bold';
  if (label === '4') return 'bg-sky-500/20 text-sky-300 border-sky-500/50 font-bold';
  if (label.includes('Wd') || label.includes('Nb')) return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  if (label === '0') return 'bg-pitch-800 text-slate-400 border-pitch-700';
  return 'bg-pitch-800 text-slate-100 border-pitch-600';
}
