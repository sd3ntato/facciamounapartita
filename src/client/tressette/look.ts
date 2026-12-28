import type { PlayerView, TableView } from '../../tressette/table.ts';
import type { Look } from '../page.ts';
import { turnOf } from '../trick/tables.ts';

function detail({ called, score, tricks }: PlayerView, quick: boolean): string {
  const main = quick ? (tricks === 1 ? '1 presa' : `${String(tricks)} prese`) : (score === 1 ? '1 punto' : `${String(score)} punti`);
  return quick && called > 0 ? `${main} · accusi +${String(called)}` : main;
}

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map(held => ({ cards: held.cards, detail: detail(held, table.quick), out: false, won: held.tricks, swept: [], shown: [] })),
  };
}
