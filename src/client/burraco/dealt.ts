import { HAND } from '../../burraco/deal.ts';
import type { TableView } from '../../burraco/table.ts';

export function dealt(before: TableView | null, after: TableView | null): boolean {
  if (after === null || before?.outcome === null) return false;
  return after.phase === 'draw' && after.pile.length === 1 && after.melds.length === 0 && after.sides.every(({ pot }) => !pot) && after.players.every(({ cards }) => cards === HAND);
}
