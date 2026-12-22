import { HAND } from '../../scala40/deal.ts';
import type { TableView } from '../../scala40/table.ts';
import { sameHand } from './hands.ts';

function untouched(table: TableView): boolean {
  return table.phase === 'draw' && table.melds.length === 0 && table.draft.length === 0 && table.beneath === null && table.players.every(held => held.out || held.cards === HAND);
}

export function dealt(before: TableView | null, after: TableView | null): boolean {
  return after !== null && untouched(after) && (before === null || !sameHand(before, after));
}
