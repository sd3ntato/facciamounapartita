import { DECK, isJoker } from './cards.ts';
import { refuse } from './errors.ts';
import { shuffled } from './random.ts';
import type { Game, Player } from './state.ts';
import { following } from './turns.ts';

const HAND = 13;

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
  return { players, dealer, turn: following(players, dealer), phase: 'draw', stock, discard, melds: [], places: {}, draft: [], openedNow: false, taken: null, outcome: null };
}

export function newGame(seats: number): Game {
  const players = Array.from({ length: seats }, (): Player => ({ hand: [], opened: false, score: 0, out: false }));
  return dealHand(players, seats - 1);
}

export function nextHand(game: Game): Game {
  refuse(game.phase !== 'scored', 'la mano non è ancora finita');
  return dealHand(game.players, following(game.players, game.dealer));
}
