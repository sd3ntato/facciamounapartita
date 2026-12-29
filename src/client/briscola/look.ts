import type { TableView } from '../../briscola/table.ts';
import type { Look } from '../page.ts';
import { turnOf } from '../trick/tables.ts';

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map(({ cards, tricks }) => ({ cards, detail: tricks === 1 ? '1 presa' : `${String(tricks)} prese`, out: false, won: tricks, swept: [], shown: [] })),
  };
}
