import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import { SIDES } from '../game/sides.ts';
import { type Game, THREE } from './state.ts';

export const HAND = 11;
const LONELY_POT = 18;

function dealt(seats: number, scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const pots = [HAND, seats === THREE ? LONELY_POT : HAND].map(cards => stock.splice(-cards));
  const players = Array.from({ length: seats }, () => ({ hand: stock.splice(-HAND) }));
  const pile = stock.splice(-1);
  const sides = scores.map(score => ({ pot: false, score }));
  return { players, sides, alone: null, quick, dealer, turn: (dealer + 1) % seats, phase: 'draw', stock, pile, pots, melds: [], places: [], owners: [], draft: [], barred: null, idle: 0, outcome: null, ready: [] };
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.turn === nextDealer(game) && game.pile.length === 1 && game.players.every(({ hand }) => hand.length === HAND) && game.melds.length === 0 && game.sides.every(({ pot }) => !pot);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(seats, Array.from({ length: seats === THREE ? THREE : SIDES }, () => 0), quick, seats - 1, shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.length, game.sides.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.length, game.sides.map(() => 0), game.quick, nextDealer(game), shuffle);
}
