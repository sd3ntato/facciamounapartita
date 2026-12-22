import type { PlayerView, TableView } from '../../scala40/table.ts';
import type { Look } from '../page.ts';

function detail({ out, score, opened }: PlayerView): string {
  return out ? `fuori · ${String(score)}` : `${String(score)} punti${opened ? ' · aperto' : ''}`;
}

export function look(table: TableView): Look {
  return {
    turn: table.phase === 'draw' || table.phase === 'play' ? table.turn : null,
    over: table.phase === 'over',
    places: table.players.map(held => ({ cards: held.cards, detail: detail(held), out: held.out, won: 0, swept: [] })),
  };
}
