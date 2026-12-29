import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK, isPlain } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game } from './state.ts';

export const HAND = 13;

const PACK = DECK.filter(isPlain).map(({ id }) => id);

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle([...PACK]);
  const players = scores.map(score => ({ hand: stock.splice(-HAND), score }));
  return { players, quick, dealer, turn: (dealer + 1) % players.length, phase: 'play', stock, settled: [], draft: [], passes: 0, outcome: null, ready: [] };
}

function untouched(game: Game): boolean {
  return game.phase === 'play' && game.turn === nextDealer(game) && game.draft.length === 0 && game.players.every(({ hand }) => hand.length === HAND);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle);
}
