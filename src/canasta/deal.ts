import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK, isWild } from '../game/french.ts';
import type { Shuffle } from '../game/random.ts';
import { SIDES } from '../game/sides.ts';
import { isRedThree } from './meld.ts';
import { type Game, sideAt } from './state.ts';

const PAIRS_HAND = 11;
const DUEL_HAND = 15;

export function handOf(seats: number): number {
  return seats === SIDES ? DUEL_HAND : PAIRS_HAND;
}

function replaced(game: Game): void {
  game.players.forEach((player, seat) => {
    for (let red = player.hand.find(isRedThree); red !== undefined; red = player.hand.find(isRedThree)) {
      const out = red;
      sideAt(game, seat).threes.push(out);
      player.hand = [...player.hand.filter(id => id !== out), ...game.stock.splice(-1)];
    }
  });
}

function turned(game: Game): void {
  for (;;) {
    const [id] = game.stock.splice(-1);
    if (id === undefined) throw new Error('the stock has no card to start the discard pile');
    game.pile.push(id);
    if (!isWild(id) && !isRedThree(id)) return;
    game.frozen = true;
  }
}

function dealt(seats: number, scores: readonly number[], quick: boolean, dealer: number, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const players = Array.from({ length: seats }, () => ({ hand: stock.splice(-handOf(seats)), laid: false }));
  const game: Game = { players, sides: scores.map(score => ({ threes: [], score })), quick, dealer, turn: (dealer + 1) % seats, phase: 'draw', stock, pile: [], frozen: false, melds: [], places: [], owners: [], draft: [], begun: 0, shared: false, outcome: null, ready: [] };
  replaced(game);
  turned(game);
  return game;
}

interface Counted {
  readonly phase: string;
  readonly turn: number;
  readonly dealer: number;
  readonly melds: readonly unknown[];
  readonly players: readonly unknown[];
  readonly stock: number;
  readonly pile: number;
  readonly threes: number;
}

export function pristine(game: Counted): boolean {
  return game.phase === 'draw' && game.turn === nextDealer(game) && game.melds.length === 0 && game.stock + game.pile + game.threes + game.players.length * handOf(game.players.length) === DECK.length;
}

function untouched(game: Game): boolean {
  return pristine({ ...game, stock: game.stock.length, pile: game.pile.length, threes: game.sides.reduce((sum, { threes }) => sum + threes.length, 0) });
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(seats, Array.from({ length: SIDES }, () => 0), quick, seats - 1, shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => dealt(game.players.length, game.sides.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.length, game.sides.map(() => 0), game.quick, nextDealer(game), shuffle);
}
