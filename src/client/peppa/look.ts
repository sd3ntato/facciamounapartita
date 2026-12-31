import type { TableView } from '../../peppa/table.ts';
import { pointsOf } from '../counting.ts';
import type { Look } from '../page.ts';
import { turnOf } from '../trick/tables.ts';

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map(({ cards, tricks, points, score }) => ({ cards, detail: table.quick ? pointsOf(points) : `${pointsOf(score)}${points === 0 ? '' : ` +${String(points)}`}`, out: false, won: tricks, swept: [], shown: [] })),
  };
}
