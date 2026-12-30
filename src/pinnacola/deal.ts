import { dealtOnce, nextDealer } from '../game/common.ts';
import type { Shuffle } from '../game/random.ts';
import { SIDES } from '../game/sides.ts';
import type { Game } from './state.ts';
import type { Variant } from './variant.ts';

export const HAND = 13;

function dealt({ cards }: Variant, seats: number, scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(cards);
  const players = Array.from({ length: seats }, () => ({ hand: stock.splice(-HAND) }));
  const pile = stock.splice(-1);
  return { players, sides: scores.map(score => ({ score })), quick, dealer, turn: (dealer + 1) % seats, phase: 'draw', stock, pile, melds: [], places: [], owners: [], draft: [], must: [], fresh: false, before: null, outcome: null, ready: [] };
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.turn === nextDealer(game) && game.pile.length === 1 && game.melds.length === 0 && game.players.every(({ hand }) => hand.length === HAND);
}

export function newGame(variant: Variant, seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(variant, seats, Array.from({ length: SIDES }, () => 0), quick, seats - 1, shuffle);
}

export function nextHand(variant: Variant, game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(variant, game.players.length, game.sides.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(variant: Variant, game: Game, shuffle: Shuffle): Game {
  return dealt(variant, game.players.length, game.sides.map(() => 0), game.quick, nextDealer(game), shuffle);
}
