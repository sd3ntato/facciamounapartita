import { HAND as RAMINO_HAND } from '../../ramino/deal.ts';
import { HAND } from '../../scala40/deal.ts';
import type { TableView } from '../../scala40/table.ts';
import { sameHand } from './hands.ts';

function untouched(table: TableView): boolean {
  const size = table.game === 'ramino' ? RAMINO_HAND : HAND;
  return table.phase === 'draw' && table.melds.length === 0 && table.draft.length === 0 && table.beneath === null && table.players.every(held => held.out || held.cards === size);
}

export function dealt(before: TableView | null, after: TableView | null): boolean {
  return after !== null && untouched(after) && (before === null || !sameHand(before, after));
}
