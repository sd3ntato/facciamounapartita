import type { TableView } from '../../belote/table.ts';
import { pointsOf } from '../counting.ts';
import type { Look } from '../page.ts';
import { turnOf } from '../trick/tables.ts';

export function look(table: TableView): Look {
  const { phase, dealer, quick, players } = table;
  return {
    ...turnOf(table),
    over: phase === 'over',
    places: players.map(({ cards, tricks, score }, seat) => {
      const counted = quick ? (tricks === 1 ? '1 presa' : `${String(tricks)} prese`) : pointsOf(score);
      return { cards, detail: phase === 'accept' && seat === dealer ? (quick ? 'mazziere' : `${String(score)} · mazziere`) : counted, out: false, won: tricks, swept: [], shown: [] };
    }),
  };
}
