import type { AnyTable } from '../../views.ts';
import type { TableOf } from '../tables.ts';

export type TrickTable = TableOf<'briscola' | 'tressette' | 'briscola-in-5' | 'marafone' | 'bestia' | 'peppa-tencia' | 'terziglio' | 'terziglio-bolognese' | 'belote' | 'tarocchino'>;

export function trickTable(table: AnyTable): TrickTable {
  if (!('trick' in table)) throw new Error(`${table.game} is not played in tricks`);
  return table;
}

const ASKING: readonly TrickTable['phase'][] = ['accept', 'call', 'ask', 'repay', 'bury', 'name', 'speak', 'offer', 'give', 'play'];

export function turnOf({ phase, turn }: TrickTable): { readonly turn: number | null } {
  return { turn: ASKING.includes(phase) ? turn : null };
}
