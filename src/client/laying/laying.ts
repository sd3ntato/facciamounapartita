import type { Laid } from '../../game/laid.ts';
import { type Meld, SHORTEST_MELD } from '../../game/meld.ts';
import type { Place } from '../../geometry.ts';
import type { AnyTable } from '../../views.ts';
import { shownTable } from '../store.ts';

export interface LaidTable extends Laid {
  readonly game: 'scala40' | 'ramino' | 'burraco' | 'machiavelli' | 'pinnacola' | 'canasta' | 'pinella' | 'ramino-pokerato';
  readonly melds: readonly Meld[];
  readonly phase: 'bet' | 'draw' | 'play' | 'scored' | 'over';
  readonly turn: number;
  readonly hand: readonly number[] | null;
  readonly discard: number | null;
}

export interface Staged {
  readonly key: number;
  readonly cards: number[];
  at: Place;
}

export interface Sliding {
  readonly key: string;
  readonly at: Place;
  readonly held: boolean;
}

export interface Laying {
  staged: Staged[];
  keys: number;
  sliding: Sliding | null;
}

export const laying: Laying = { staged: [], keys: 0, sliding: null };

export function laidTable(table: AnyTable): LaidTable {
  if (table.game === 'machiavelli') return { ...table, melds: [], places: [], discard: null };
  if (!('places' in table)) throw new Error(`nothing is laid on a ${table.game} table`);
  return table;
}

export function currentLaid(): LaidTable | null {
  const table = shownTable();
  return table === null ? null : laidTable(table);
}

export const UNFINISHED = 'servono almeno 3 carte: toccale per riprenderle';

export function arranging({ game, phase }: LaidTable): boolean {
  return phase === 'play' || (game === 'canasta' && phase === 'draw');
}

export function unfinished(): boolean {
  return laying.staged.some(({ cards }) => cards.length < SHORTEST_MELD);
}

export function stagedCards(): number[] {
  return laying.staged.flatMap(group => group.cards);
}

export function laidCards({ melds, draft }: Laid): number[] {
  return [...melds, ...draft].flatMap(group => group.cards);
}
