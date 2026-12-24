import { dealtOnce, nextDealer } from '../game/common.ts';
import { refuse } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import { type Game, SIDES } from './state.ts';

export const HAND = 11;

function dealt(seats: number, scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const pots = scores.map(() => stock.splice(-HAND));
  const players = Array.from({ length: seats }, () => ({ hand: stock.splice(-HAND) }));
  const pile = stock.splice(-1);
  const sides = scores.map(score => ({ pot: false, score }));
  return { players, sides, quick, dealer, turn: (dealer + 1) % seats, phase: 'draw', stock, pile, pots, melds: [], places: [], owners: [], draft: [], barred: null, idle: 0, outcome: null, ready: [] };
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.turn === nextDealer(game) && game.pile.length === 1 && game.players.every(({ hand }) => hand.length === HAND) && game.melds.length === 0 && game.sides.every(({ pot }) => !pot);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  refuse(seats % SIDES !== 0, 'a burraco si gioca in due o in quattro: aspettate il quarto o aggiungete un bot');
  return dealt(seats, Array.from({ length: SIDES }, () => 0), quick, seats - 1, shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.length, game.sides.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.length, game.sides.map(() => 0), game.quick, nextDealer(game), shuffle);
}
