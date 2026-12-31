import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import type { Game, Player } from './state.ts';

export const HAND = 12;
const TURNS = 2;

export function roundsFor(seats: number): number {
  return seats * TURNS;
}

function dealt(scores: readonly number[], quick: boolean, round: number, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const players = scores.map((score): Player => ({ hand: stock.splice(-HAND), won: [], offer: null, passed: false, score }));
  return { players, quick, round, dealer, turn: (dealer + 1) % scores.length, phase: 'call', best: null, asked: null, stock, monte: [], trick: [], outcome: null, ready: [] };
}

function scoresOf({ players }: Game): number[] {
  return players.map(({ score }) => score);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, 1, seats - 1, shuffle);
}

export function dealAgain(game: Game): Game {
  const { quick, round, dealer, players } = game;
  return dealt(scoresOf(game), quick, round, dealer, cards => shuffledAs(cards, players.map(({ hand }) => hand.join()).join(' ')));
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  const untouched = game.phase === 'call' && game.players.every(({ passed, offer }) => !passed && offer === null);
  return dealtOnce(game, untouched, () => dealt(scoresOf(game), game.quick, game.round + 1, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, 1, nextDealer(game), shuffle);
}
