import { dealtOnce, nextDealer } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import { card, DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import { callFor, openingSweeps } from './calling.ts';
import type { Game, Player, ScopaName } from './state.ts';
import { ACE } from './taking.ts';

const KING = 10;
const TOO_MANY_KINGS = 3;
const TOO_MANY_ACES = 2;

interface Share {
  readonly hand: number;
  readonly lying: number;
}

export function shareOf(name: ScopaName): Share {
  return name === 'scopone-scientifico' ? { hand: 10, lying: 0 } : { hand: 3, lying: 4 };
}

export function dealable(lying: readonly number[], name: ScopaName): boolean {
  const [rank, tooMany] = name === 'cirulla' ? [ACE, TOO_MANY_ACES] : [KING, TOO_MANY_KINGS];
  return lying.filter(id => card(id).rank === rank).length < tooMany;
}

function spread(shuffle: Shuffle, lying: number, name: ScopaName): number[] {
  for (;;) {
    const deck = shuffle(DECK.map(({ id }) => id));
    if (dealable(deck.slice(DECK.length - lying), name)) return deck;
  }
}

function openFor(game: Game, dealer: number): void {
  const sweeps = openingSweeps(game.lying);
  if (sweeps === 0) {
    callFor(game, entry(game.players, game.turn, 'player'), game.turn);
    return;
  }
  entry(game.players, dealer, 'player').bonus = sweeps - 1;
  game.take = { seat: dealer, cards: [...game.lying], sweep: entry(game.lying, 0, 'card') };
  game.last = dealer;
  game.turn = dealer;
  game.phase = 'taken';
}

function dealt(scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle, name: ScopaName): Game {
  const share = shareOf(name);
  const stock = spread(shuffle, share.lying, name);
  const lying = stock.splice(DECK.length - share.lying);
  const players = scores.map((score): Player => ({ hand: stock.splice(-share.hand), won: [], swept: [], bonus: 0, shown: false, score }));
  const game: Game = { players, quick, dealer, turn: (dealer + 1) % scores.length, phase: 'play', stock, lying, matta: [], call: null, take: null, last: null, outcome: null, ready: [] };
  if (name === 'cirulla') openFor(game, dealer);
  return game;
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle, name: ScopaName): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, seats - 1, shuffle, name);
}

export function untouched(stock: number, hands: readonly number[], name: ScopaName): boolean {
  const { hand, lying } = shareOf(name);
  return hands.every(cards => cards === hand) && stock === DECK.length - lying - hand * hands.length;
}

export function nextHand(game: Game, shuffle: Shuffle, name: ScopaName): Game {
  return dealtOnce(game, untouched(game.stock.length, game.players.map(({ hand }) => hand.length), name), () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle, name));
}

export function rematch(game: Game, shuffle: Shuffle, name: ScopaName): Game {
  return dealt(game.players.map(() => 0), game.quick, nextDealer(game), shuffle, name);
}
