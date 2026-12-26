export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export function ballChipStyle(label: string, wicket: boolean): string {
  if (wicket) return 'bg-signal-wicket/20 text-rose-200 border-signal-wicket/60 font-bold';
  if (label === '6') return 'bg-volt-400 text-stadium-950 border-volt-300 font-extrabold';
  if (label === '4') return 'bg-signal-four/20 text-sky-200 border-signal-four/60 font-bold';
  if (label.includes('Wd') || label.includes('Nb')) return 'bg-signal-warn/20 text-amber-200 border-signal-warn/50 font-semibold';
  if (label === '0') return 'bg-stadium-800/90 text-slate-400 border-stadium-700';
  return 'bg-teal-500/15 text-teal-200 border-teal-500/40 font-semibold';
}
