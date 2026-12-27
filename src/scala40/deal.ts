import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK, isJoker } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game, Player } from './state.ts';
import { following } from './turns.ts';

export const HAND = 13;

function opener(stock: number[]): number {
  const index = stock.map(isJoker).lastIndexOf(false);
  const [top] = index < 0 ? [] : stock.splice(index, 1);
  if (top === undefined) throw new Error('the stock has no card to start the discard pile');
  return top;
}

export function dealHand(previous: readonly Player[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(held => held.id));
  const seed = stock.join();
  const players = previous.map(held => ({ ...held, hand: held.out ? [] : stock.splice(-HAND), opened: false }));
  const discard = [opener(stock)];
  return { players, quick, seed, dealer, turn: following(players, dealer), phase: 'draw', stock, discard, melds: [], places: [], draft: [], taken: null, outcome: null, ready: [] };
}

function fresh(seats: number): Player[] {
  return Array.from({ length: seats }, () => ({ hand: [], opened: false, score: 0, out: false }));
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealHand(fresh(seats), quick, seats - 1, shuffle);
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.discard.length === 1 && game.turn === following(game.players, game.dealer);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealHand(game.players, game.quick, following(game.players, game.dealer), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealHand(fresh(game.players.length), game.quick, nextDealer(game), shuffle);
}
