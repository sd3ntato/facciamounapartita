import type { TableView } from '../../scala40/table.ts';

export function sameHand(before: TableView, after: TableView): boolean {
  if (after.outcome !== null) return true;
  return before.outcome === null && before.players.every((held, seat) => held.score === after.players[seat]?.score);
}
