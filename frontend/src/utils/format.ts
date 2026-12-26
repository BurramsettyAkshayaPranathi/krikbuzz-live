export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export function ballChipStyle(label: string, wicket: boolean): string {
  if (wicket) return 'bg-red-600 text-white border-red-700 font-bold';
  if (label === '6') return 'bg-brand-600 text-white border-brand-700 font-extrabold';
  if (label === '4') return 'bg-sky-100 text-sky-800 border-sky-300 font-bold dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/50';
  if (label.includes('Wd') || label.includes('Nb')) return 'bg-amber-100 text-amber-800 border-amber-300 font-semibold dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/50';
  if (label === '0') return 'bg-soft text-muted border-line';
  return 'bg-surface text-ink border-line font-semibold';
}
