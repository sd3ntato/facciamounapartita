import type { PlayerView, TableView } from '../../chiamata/table.ts';
import type { Look } from '../page.ts';
import { signed } from '../signed.ts';
import { turnOf } from '../trick/tables.ts';

function detail({ score, tricks }: PlayerView, { called, quick }: TableView): string {
  if (quick) return called === null ? '' : tricks === 1 ? '1 presa' : `${String(tricks)} prese`;
  return Math.abs(score) === 1 ? `${signed(score)} punto` : `${signed(score)} punti`;
}

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map((held, seat) => ({ cards: held.cards, detail: [detail(held, table), table.called === null && seat === table.dealer ? 'mazziere' : ''].filter(text => text !== '').join(' · '), out: false, won: held.tricks, swept: [] })),
  };
}
