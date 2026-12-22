import { DECK, isJoker } from '../game/french.ts';
import { refuse } from '../game/errors.ts';
import { shuffled } from '../game/random.ts';
import type { Game, Player } from './state.ts';
import { following } from './turns.ts';

export const HAND = 13;

function opener(stock: number[]): number {
  const index = stock.map(isJoker).lastIndexOf(false);
  const [top] = index < 0 ? [] : stock.splice(index, 1);
  if (top === undefined) throw new Error('the stock has no card to start the discard pile');
  return top;
}

export function dealHand(previous: readonly Player[], dealer: number): Game {
  const stock = shuffled(DECK.map(held => held.id));
  const players = previous.map(held => ({ ...held, hand: held.out ? [] : stock.splice(-HAND), opened: false }));
  const discard = [opener(stock)];
  return { players, dealer, turn: following(players, dealer), phase: 'draw', stock, discard, melds: [], places: [], draft: [], taken: null, outcome: null, ready: [] };
}

function fresh(seats: number): Player[] {
  return Array.from({ length: seats }, () => ({ hand: [], opened: false, score: 0, out: false }));
}

export function newGame(seats: number): Game {
  return dealHand(fresh(seats), seats - 1);
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.discard.length === 1 && game.turn === following(game.players, game.dealer);
}

export function nextHand(game: Game): Game {
  if (untouched(game)) return game;
  refuse(game.phase !== 'scored', 'la mano non è ancora finita');
  return dealHand(game.players, following(game.players, game.dealer));
}

export function rematch(game: Game): Game {
  const seats = game.players.length;
  return dealHand(fresh(seats), (game.dealer + 1) % seats);
}
