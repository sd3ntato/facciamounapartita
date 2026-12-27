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

interface Dealing {
  readonly newGame: (seats: number, quick: boolean, shuffle: Shuffle) => Game;
  readonly nextHand: (game: Game, shuffle: Shuffle) => Game;
  readonly rematch: (game: Game, shuffle: Shuffle) => Game;
}

function fresh(seats: number): Player[] {
  return Array.from({ length: seats }, () => ({ hand: [], opened: false, score: 0, out: false }));
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.discard.length === 1 && game.turn === following(game.players, game.dealer);
}

export function dealing(size: number): Dealing {
  const dealHand = (previous: readonly Player[], quick: boolean, dealer: number, shuffle: Shuffle): Game => {
    const stock = shuffle(DECK.map(held => held.id));
    const seed = stock.join();
    const players = previous.map(held => ({ ...held, hand: held.out ? [] : stock.splice(-size), opened: false }));
    const discard = [opener(stock)];
    return { players, quick, seed, dealer, turn: following(players, dealer), phase: 'draw', stock, discard, melds: [], places: [], draft: [], taken: null, outcome: null, ready: [] };
  };
  return {
    newGame: (seats, quick, shuffle) => dealHand(fresh(seats), quick, seats - 1, shuffle),
    nextHand: (game, shuffle) => dealtOnce(game, untouched(game), () => dealHand(game.players, game.quick, following(game.players, game.dealer), shuffle)),
    rematch: (game, shuffle) => dealHand(fresh(game.players.length), game.quick, nextDealer(game), shuffle),
  };
}

export const { newGame, nextHand, rematch } = dealing(HAND);
