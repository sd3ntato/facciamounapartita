import type { TableView as BologneseTable } from '../../bolognese/table.ts';
import type { PlayerView, TableView } from '../../terziglio/table.ts';
import type { Look } from '../page.ts';
import { signed } from '../signed.ts';
import { turnOf } from '../trick/tables.ts';

export interface Unit {
  readonly one: string;
  readonly many: string;
}

export const POINTS: Unit = { one: 'punto', many: 'punti' };

function detail({ quick, dealer, phase }: TableView | BologneseTable, { score, tricks }: Pick<PlayerView, 'score' | 'tricks'>, seat: number, { one, many }: Unit): string {
  const counted = quick ? (tricks === 1 ? '1 presa' : `${String(tricks)} prese`) : `${signed(score)} ${Math.abs(score) === 1 ? one : many}`;
  return phase === 'call' && seat === dealer ? `${quick ? '' : `${signed(score)} · `}mazziere` : counted;
}

export function look(table: TableView | BologneseTable, unit: Unit): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map((held, seat) => ({ cards: held.cards, detail: detail(table, held, seat, unit), out: false, won: held.tricks, swept: [], shown: [] })),
  };
}
