import { nextDealer } from '../game/common.ts';
import { refuse } from '../game/errors.ts';
import { shuffled } from '../game/random.ts';
import { DECK } from '../game/neapolitan.ts';
import type { Game } from './state.ts';

export const HAND = 3;
const LEFT_OUT = 11;

function deck(seats: number): number[] {
  const ids = DECK.map(({ id }) => id);
  return ids.length % seats === 0 ? ids : ids.filter(id => id !== LEFT_OUT);
}

function dealt(seats: number, dealer: number): Game {
  const stock = shuffled(deck(seats));
  const players = Array.from({ length: seats }, () => ({ hand: stock.splice(-HAND), won: [] }));
  const [trump] = stock;
  if (trump === undefined) throw new Error('the stock has no card to turn up');
  return { players, dealer, turn: (dealer + 1) % seats, phase: 'play', stock, trump, trick: [], ready: [] };
}

export function newGame(seats: number): Game {
  return dealt(seats, seats - 1);
}

export function rematch(game: Game): Game {
  return dealt(game.players.length, nextDealer(game));
}

function untouched(game: Game): boolean {
  return game.phase === 'play' && game.trick.length === 0 && game.players.every(({ won }) => won.length === 0);
}

export function next(game: Game): Game {
  refuse(!untouched(game), 'la partita non è ancora finita');
  return game;
}
