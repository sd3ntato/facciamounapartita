import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import { firstAfter } from './calling.ts';
import type { Game, Player } from './state.ts';

function dealt(scores: readonly number[], quick: boolean, round: number, dealer: number, shuffle: Shuffle): Game {
  const cards = shuffle(DECK.map(({ id }) => id));
  const each = cards.length / scores.length;
  const players = scores.map((score, seat): Player => ({ hand: cards.slice(seat * each, (seat + 1) * each), won: [], offer: null, passed: false, score }));
  return { players, quick, round, dealer, turn: firstAfter({ dealer, players }), phase: 'call', best: null, called: null, partner: null, trick: [], outcome: null, ready: [] };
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
  const untouched = game.phase === 'call' && game.best === null && game.players.every(({ passed }) => !passed);
  return dealtOnce(game, untouched, () => dealt(scoresOf(game), game.quick, game.round + 1, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, 1, nextDealer(game), shuffle);
}
