import { HAND } from '../../burraco/deal.ts';
import { sideOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';

export interface Changes {
  readonly seat: number;
  readonly drew: boolean;
  readonly took: readonly number[];
  readonly laid: readonly number[];
  readonly discarded: number | null;
  readonly reached: boolean;
}

function meldedBy(table: TableView, side: number): number[] {
  return table.sides[side]?.melds.flatMap(meld => meld.cards) ?? [];
}

export function changes(old: TableView | null, now: TableView | null): Changes | null {
  if (old === null || now === null || old.outcome !== null) return null;
  const seat = old.turn;
  const side = sideOf(seat);
  const known = new Set(meldedBy(old, side));
  return {
    seat,
    drew: now.stock < old.stock,
    took: old.phase === 'draw' && now.pile.length < old.pile.length ? old.pile : [],
    laid: meldedBy(now, side).filter(id => !known.has(id)),
    discarded: old.phase === 'play' && now.pile.length > old.pile.length ? now.pile.at(-1) ?? null : null,
    reached: now.pots < old.pots,
  };
}

export function dealt(old: TableView | null, now: TableView | null): boolean {
  if (now === null || old?.outcome === null) return false;
  return now.phase === 'draw' && now.pile.length === 1 && now.sides.every(({ melds, pot }) => melds.length === 0 && !pot) && now.players.every(({ cards }) => cards === HAND);
}
