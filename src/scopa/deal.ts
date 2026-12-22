import { refuse } from '../game/errors.ts';
import { card, DECK } from '../game/neapolitan.ts';
import { shuffled } from '../game/random.ts';
import type { Game, Player } from './state.ts';

export const HAND = 3;
const LYING = 4;
const KING = 10;
const TOO_MANY_KINGS = 3;

export function dealable(lying: readonly number[]): boolean {
  return lying.filter(id => card(id).rank === KING).length < TOO_MANY_KINGS;
}

function spread(): number[] {
  for (;;) {
    const deck = shuffled(DECK.map(({ id }) => id));
    if (dealable(deck.slice(-LYING))) return deck;
  }
}

function dealt(scores: readonly number[], dealer: number): Game {
  const stock = spread();
  const lying = stock.splice(-LYING);
  const players = scores.map((score): Player => ({ hand: stock.splice(-HAND), won: [], swept: [], score }));
  return { players, dealer, turn: (dealer + 1) % scores.length, phase: 'play', stock, lying, take: null, last: null, outcome: null, ready: [] };
}

function following(game: Game): number {
  return (game.dealer + 1) % game.players.length;
}

export function newGame(seats: number): Game {
  return dealt(Array.from({ length: seats }, () => 0), seats - 1);
}

function untouched(game: Game): boolean {
  return game.phase === 'play' && game.players.every(({ hand, won }) => hand.length === HAND && won.length === 0);
}

export function nextHand(game: Game): Game {
  if (untouched(game)) return game;
  refuse(game.phase !== 'scored', 'la mano non è ancora finita');
  return dealt(game.players.map(({ score }) => score), following(game));
}

export function rematch(game: Game): Game {
  return dealt(game.players.map(() => 0), following(game));
}
