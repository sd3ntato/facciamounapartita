import { dealtOnce, nextDealer } from '../game/common.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import { PACK } from './cards.ts';
import type { Game, Player } from './state.ts';

export const HAND = 8;
export const FIRST = 5;

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(PACK);
  const players = scores.map((score): Player => ({ hand: stock.splice(-FIRST), won: [], score }));
  const turned = stock.pop();
  if (turned === undefined) throw new Error('there is no card to turn up');
  return { players, quick, dealer, turn: (dealer + 1) % scores.length, phase: 'accept', passes: 0, stock, turned, trump: null, bidder: null, trick: [], declared: [], belote: null, outcome: null, ready: [] };
}

function scoresOf({ players }: Game): number[] {
  return players.map(({ score }) => score);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle);
}

export function dealAgain(game: Game): Game {
  const seed = game.players.map(({ hand }) => hand.join()).join(' ');
  return dealt(scoresOf(game), game.quick, nextDealer(game), cards => shuffledAs(cards, seed));
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, game.phase === 'accept' && game.passes === 0, () => dealt(scoresOf(game), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle);
}
