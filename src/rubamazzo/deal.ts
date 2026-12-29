import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game, Player } from './state.ts';

export const HAND = 3;
export const LYING = 4;

function dealt(seats: number, quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const lying = stock.splice(-LYING);
  const players = Array.from({ length: seats }, (): Player => ({ hand: stock.splice(-HAND), won: [] }));
  return { players, quick, dealer, turn: (dealer + 1) % seats, phase: 'play', stock, lying, take: null, last: null, outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(seats, quick, seats - 1, shuffle);
}

export function untouched(stock: number, hands: readonly number[]): boolean {
  return hands.every(cards => cards === HAND) && stock === DECK.length - LYING - HAND * hands.length;
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.length, game.quick, nextDealer(game), shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game.stock.length, game.players.map(({ hand }) => hand.length)), () => rematch(game, shuffle));
}
