import type { Play } from '../moves.ts';
import { perform } from '../perform.ts';
import type { Game } from '../state.ts';
import { type TableView, tableView } from '../table.ts';

const MOST_MOVES = 60;

export function handOf(table: TableView): readonly number[] {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  return table.hand;
}

function imagined(table: TableView, seat: number): Game {
  const players = table.players.map((held, index) => ({ hand: index === seat ? [...handOf(table)] : [], opened: held.opened, score: held.score, out: held.out }));
  return {
    players,
    quick: table.quick,
    seed: '',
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
    ready: [],
  };
}

export function finishes(table: TableView, seat: number, next: (table: TableView, seat: number, watching: readonly number[]) => Play | null): boolean {
  let game = perform(imagined(table, seat), seat, { type: 'take' });
  for (let step = 0; step < MOST_MOVES; step += 1) {
    if (game.turn !== seat || game.outcome !== null) return true;
    const move = next(tableView(game, seat), seat, []);
    if (move === null) return false;
    game = perform(game, seat, move);
  }
  return false;
}
