import type { PlayerView, TableView } from '../../chiamata/table.ts';
import type { Look } from '../page.ts';
import { signed } from '../signed.ts';
import { turnOf } from '../trick/tables.ts';

function counted({ score, tricks }: PlayerView, quick: boolean): string {
  if (quick) return tricks === 1 ? '1 presa' : `${String(tricks)} prese`;
  return Math.abs(score) === 1 ? `${signed(score)} punto` : `${signed(score)} punti`;
}

function detail({ called, dealer, quick }: TableView, held: PlayerView, seat: number): string {
  if (called !== null) return counted(held, quick);
  const dealing = seat === dealer;
  if (quick) return dealing ? 'mazziere' : '';
  return dealing ? `${signed(held.score)} · mazziere` : counted(held, quick);
}

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map((held, seat) => ({ cards: held.cards, detail: detail(table, held, seat), out: false, won: held.tricks, swept: [], shown: [] })),
  };
}
