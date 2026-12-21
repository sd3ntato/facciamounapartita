import { perform, type Room } from '../game/room.ts';
import type { Game } from '../game/state.ts';
import { tableView } from '../game/view.ts';
import type { Play } from '../protocol.ts';
import type { TableView } from '../views.ts';

const MOST_MOVES = 60;

export function handOf(table: TableView): readonly number[] {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  return table.hand;
}

function imagined(table: TableView, seat: number): Game {
  const players = table.players.map((held, index) => ({ hand: index === seat ? [...handOf(table)] : [], opened: held.opened, score: held.score, out: held.out }));
  return {
    players,
    dealer: seat,
    turn: seat,
    phase: 'draw',
    stock: [],
    discard: table.discard === null ? [] : [table.discard],
    melds: [...table.melds],
    places: [...table.places],
    draft: [],
    taken: null,
    outcome: null,
  };
}

export function finishes(table: TableView, seat: number, next: (table: TableView, seat: number, watching: readonly number[]) => Play | null): boolean {
  const room: Room = { size: 4, seats: [], game: imagined(table, seat) };
  perform(room, seat, { type: 'take' });
  for (let step = 0; step < MOST_MOVES; step += 1) {
    if (room.game?.turn !== seat || room.game.outcome !== null) return true;
    const move = next(tableView(room.game, seat), seat, []);
    if (move === null) return false;
    perform(room, seat, move);
  }
  return false;
}
