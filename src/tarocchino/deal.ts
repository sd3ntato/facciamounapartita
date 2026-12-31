import { dealtOnce, nextDealer } from '../game/common.ts';
import type { Shuffle } from '../game/random.ts';
import { IDS } from './cards.ts';
import type { Game, Player } from './state.ts';

export const HAND = 15;

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const cards = shuffle(IDS);
  const players = scores.map((score): Player => ({ hand: cards.splice(-HAND), won: [], tricks: 0, declared: null, score }));
  players[dealer]?.hand.push(...cards.splice(0));
  return { players, quick, dealer, turn: dealer, phase: 'bury', stock: [], trick: [], outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, game.phase === 'bury', () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle);
}
