import type { PlayerView, TableView } from '../../terziglio/table.ts';
import type { Look } from '../page.ts';
import { signed } from '../signed.ts';
import { turnOf } from '../trick/tables.ts';

function detail({ quick, dealer, phase }: TableView, { score, tricks }: PlayerView, seat: number): string {
  const counted = quick ? (tricks === 1 ? '1 presa' : `${String(tricks)} prese`) : `${signed(score)} ${Math.abs(score) === 1 ? 'punto' : 'punti'}`;
  return phase === 'call' && seat === dealer ? `${quick ? '' : `${signed(score)} · `}mazziere` : counted;
}

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map((held, seat) => ({ cards: held.cards, detail: detail(table, held, seat), out: false, won: held.tricks, swept: [], shown: [] })),
  };
}
