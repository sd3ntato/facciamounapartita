import type { PlayerView, TableView } from '../../tressette/table.ts';
import { pointsOf } from '../counting.ts';
import type { Look, SeatLook } from '../page.ts';
import { turnOf } from '../trick/tables.ts';

function detail({ called, score, tricks }: PlayerView, quick: boolean, bonus: string): string {
  const main = quick ? (tricks === 1 ? '1 presa' : `${String(tricks)} prese`) : pointsOf(score);
  return quick && called > 0 ? `${main} · ${bonus} +${String(called)}` : main;
}

export function placesOf(players: readonly PlayerView[], quick: boolean, bonus: string): SeatLook[] {
  return players.map(held => ({ cards: held.cards, detail: detail(held, quick, bonus), out: false, won: held.tricks, swept: [], shown: [] }));
}

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: placesOf(table.players, table.quick, 'accusi'),
  };
}
