import { dealtOnce, nextDealer } from '../game/common.ts';
import { card, DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game, Player } from './state.ts';

export const HAND = 3;
export const LYING = 4;
const KING = 10;
const TOO_MANY_KINGS = 3;

export function dealable(lying: readonly number[]): boolean {
  return lying.filter(id => card(id).rank === KING).length < TOO_MANY_KINGS;
}

function spread(shuffle: Shuffle): number[] {
  for (;;) {
    const deck = shuffle(DECK.map(({ id }) => id));
    if (dealable(deck.slice(-LYING))) return deck;
  }
}

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = spread(shuffle);
  const lying = stock.splice(-LYING);
  const players = scores.map((score): Player => ({ hand: stock.splice(-HAND), won: [], swept: [], score }));
  return { players, quick, dealer, turn: (dealer + 1) % scores.length, phase: 'play', stock, lying, take: null, last: null, outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle);
}

function untouched(game: Game): boolean {
  return game.phase === 'play' && game.players.every(({ hand, won }) => hand.length === HAND && won.length === 0);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle);
}
