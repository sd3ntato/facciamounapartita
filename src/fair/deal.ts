import { CHIPS } from '../game/betting.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import type { Shuffle } from '../game/random.ts';
import { openLot } from './auction.ts';
import { ENTRY, HAND } from './course.ts';
import { FIGURES } from './figures.ts';
import type { Game, Player } from './state.ts';

function dealt(seats: number, quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(FIGURES.map(({ id }) => id));
  const draws = shuffle(FIGURES.map(({ id }) => id));
  const players = Array.from({ length: seats }, (): Player => ({ hand: stock.splice(-HAND), chips: CHIPS - ENTRY }));
  const game: Game = { players, quick, dealer, turn: dealer, phase: 'bid', pot: ENTRY * seats, stock, lot: null, lots: 0, asking: [], draws, drawn: 0, fresh: [], prizes: [], outcome: null, ready: [] };
  openLot(game);
  return game;
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(seats, quick, seats - 1, shuffle);
}

export function untouched({ lots, lot }: { readonly lots: number; readonly lot: { readonly best: unknown; readonly out: readonly number[] } | null }): boolean {
  return lots === 1 && lot?.best === null && lot.out.length === 0;
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.length, game.quick, nextDealer(game), shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => rematch(game, shuffle));
}
