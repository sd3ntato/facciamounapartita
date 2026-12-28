import { laidTurn } from '../../game/laid.ts';
import type { PlayerView, TableView } from '../../scala40/table.ts';
import type { Look } from '../page.ts';

function detail({ out, score, opened }: PlayerView, quick: boolean): string {
  if (quick) return opened ? 'aperto' : '';
  return out ? `fuori · ${String(score)}` : `${String(score)} punti${opened ? ' · aperto' : ''}`;
}

export function look(table: TableView): Look {
  return {
    turn: laidTurn(table),
    over: table.phase === 'over',
    places: table.players.map(held => ({ cards: held.cards, detail: detail(held, table.quick), out: held.out, won: 0, swept: [], shown: [] })),
  };
}
