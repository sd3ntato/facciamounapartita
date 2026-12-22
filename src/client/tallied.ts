import type { Grant, Stats } from '../protocol.ts';

function counted(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

export function tallied(grant: Grant, stats: Stats): string {
  const counts = [counted(stats.played, 'partita', 'partite'), counted(stats.won, 'vinta', 'vinte')];
  if (stats.closed !== null) counts.push(counted(stats.closed, 'chiusura', 'chiusure'));
  return [grant.name ?? 'il tuo account', ...counts].join(' · ');
}
