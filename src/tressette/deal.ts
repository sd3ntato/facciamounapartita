import { dealtOnce, nextDealer } from '../game/common.ts';
import { refuse } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game, Player } from './state.ts';

export const HAND = 10;
const SIDES = 2;

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const players = scores.map((score): Player => ({ hand: stock.splice(-HAND), won: [], called: 0, score }));
  return { players, quick, dealer, turn: (dealer + 1) % scores.length, phase: 'play', stock, trick: [], drawn: [], calls: [], outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  refuse(seats % SIDES !== 0, 'a tressette si gioca in due o in quattro: aspettate il quarto o aggiungete un bot');
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle);
}

export function firstTrick(game: Game): boolean {
  return game.players.every(({ won }) => won.length === 0);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  const untouched = game.phase === 'play' && game.trick.length === 0 && firstTrick(game);
  return dealtOnce(game, untouched, () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle);
}
