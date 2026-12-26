import type { Grant, Stats } from '../protocol.ts';
import { me } from './social/me.ts';

function counted(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

export function knownAs(grant: Grant): string | null {
  return me()?.profile?.name ?? grant.name;
}

export function titleOf(grant: Grant): string {
  return knownAs(grant) ?? 'il tuo account';
}

export function tallied(grant: Grant, stats: Stats): string {
  const counts = [counted(stats.played, 'partita', 'partite'), counted(stats.won, 'vinta', 'vinte')];
  if (stats.closed !== null) counts.push(counted(stats.closed, 'chiusura', 'chiusure'));
  return [titleOf(grant), ...counts].join(' · ');
}
