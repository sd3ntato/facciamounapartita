import { dealtOnce, nextDealer } from '../game/common.ts';
import { card, DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import type { Game, Player, ScopaName } from './state.ts';

const KING = 10;
const TOO_MANY_KINGS = 3;

interface Share {
  readonly hand: number;
  readonly lying: number;
}

export function shareOf(name: ScopaName): Share {
  return name === 'scopone-scientifico' ? { hand: 10, lying: 0 } : { hand: 3, lying: 4 };
}

export function dealable(lying: readonly number[]): boolean {
  return lying.filter(id => card(id).rank === KING).length < TOO_MANY_KINGS;
}

function spread(shuffle: Shuffle, lying: number): number[] {
  for (;;) {
    const deck = shuffle(DECK.map(({ id }) => id));
    if (dealable(deck.slice(DECK.length - lying))) return deck;
  }
}

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle, name: ScopaName): Game {
  const share = shareOf(name);
  const stock = spread(shuffle, share.lying);
  const lying = stock.splice(DECK.length - share.lying);
  const players = scores.map((score): Player => ({ hand: stock.splice(-share.hand), won: [], swept: [], score }));
  return { players, quick, dealer, turn: (dealer + 1) % scores.length, phase: 'play', stock, lying, take: null, last: null, outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle, name: ScopaName): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle, name);
}

function untouched(game: Game, name: ScopaName): boolean {
  return game.phase === 'play' && game.players.every(({ hand, won }) => hand.length === shareOf(name).hand && won.length === 0);
}

export function nextHand(game: Game, shuffle: Shuffle, name: ScopaName): Game {
  return dealtOnce(game, untouched(game, name), () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle, name));
}

export function rematch(game: Game, shuffle: Shuffle, name: ScopaName): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle, name);
}
