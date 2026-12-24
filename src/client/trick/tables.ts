import type { AnyTable } from '../../views.ts';
import type { TableOf } from '../tables.ts';

export type TrickTable = TableOf<'briscola' | 'tressette'>;

export function trickTable(table: AnyTable): TrickTable {
  if (table.game !== 'briscola' && table.game !== 'tressette') throw new Error(`${table.game} is not played in tricks`);
  return table;
}

export function turnOf({ phase, turn }: TrickTable): { readonly turn: number | null } {
  return { turn: phase === 'play' ? turn : null };
}
