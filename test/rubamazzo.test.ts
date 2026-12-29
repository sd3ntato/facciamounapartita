import assert from 'node:assert/strict';
import test from 'node:test';
import { DECK } from '../src/game/neapolitan.ts';
import type { Play } from '../src/rubamazzo/moves.ts';
import { RUBAMAZZO } from '../src/rubamazzo/rules.ts';
import type { Game } from '../src/rubamazzo/state.ts';
import { playsOf } from '../src/rubamazzo/taking.ts';
import { RUBAMAZZO_KIND } from '../src/worker/rubamazzo.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;

function card(rank: number, suit: number): number {
  return suit * 10 + rank - 1;
}

function game(hands: readonly number[][], piles: readonly number[][], lying: number[], stock: number[] = []): Game {
  return { players: hands.map((hand, seat) => ({ hand: [...hand], won: [...piles[seat] ?? []] })), quick: true, dealer: hands.length - 1, turn: 0, phase: 'play', stock, lying, take: null, last: null, outcome: null, ready: [] };
}

function done(now: Game, seat: number, play: Play): Game {
  const played = RUBAMAZZO.play(now, seat, play);
  return RUBAMAZZO.rest(played) === null ? played : RUBAMAZZO.proceed(played);
}

test('a card takes its equal before any sum, and steals every pile with its equal on top', () => {
  const table = { lying: [card(7, COPPE), card(3, SPADE), card(4, SPADE)], tops: [null, card(7, BASTONI), card(2, DENARI)] };
  assert.deepEqual(playsOf(table, card(7, DENARI), 0), [{ type: 'steal', card: card(7, DENARI), from: 1 }, { type: 'lay', card: card(7, DENARI), take: [card(7, COPPE)] }]);
  assert.deepEqual(playsOf({ ...table, lying: [card(3, SPADE), card(4, SPADE)], tops: [null, null, null] }, card(7, DENARI), 0), [{ type: 'lay', card: card(7, DENARI), take: [card(3, SPADE), card(4, SPADE)] }]);
});

test('a stolen pile goes under the card that stole it, and leaves its owner with nothing', () => {
  const now = done(game([[card(5, DENARI), card(1, DENARI)], [card(2, COPPE)]], [[card(9, SPADE)], [card(5, COPPE), card(5, SPADE)]], [card(10, SPADE)]), 0, { type: 'steal', card: card(5, DENARI), from: 1 });
  assert.deepEqual(now.players.map(({ won }) => won), [[card(9, SPADE), card(5, COPPE), card(5, SPADE), card(5, DENARI)], []]);
  assert.deepEqual([now.lying, now.turn], [[card(10, SPADE)], 1]);
});

test('whoever can take or steal must do it', () => {
  const now = (): Game => game([[card(5, DENARI)], [card(2, COPPE)]], [[], [card(5, SPADE)]], [card(10, SPADE)]);
  assert.throws(() => RUBAMAZZO.play(now(), 0, { type: 'lay', card: card(5, DENARI), take: [] }), /devi prendere/u);
  assert.throws(() => RUBAMAZZO.play(now(), 0, { type: 'steal', card: card(5, DENARI), from: 0 }), /non puoi rubare/u);
  assert.throws(() => RUBAMAZZO.play(now(), 1, { type: 'lay', card: card(2, COPPE), take: [] }), /non è il tuo turno/u);
});

test('the last taker gets what is left on the table, and the most cards win', () => {
  let now = game([[card(6, DENARI)], [card(2, COPPE)]], [[], [card(1, SPADE), card(1, COPPE)]], [card(6, SPADE), card(10, SPADE)]);
  now = done(now, 0, { type: 'lay', card: card(6, DENARI), take: [card(6, SPADE)] });
  now = done(now, 1, { type: 'lay', card: card(2, COPPE), take: [] });
  assert.deepEqual([now.phase, now.players.map(({ won }) => won.length), now.outcome?.winners], ['over', [4, 2], [0]]);
});

test('bots play whole games in two, three and four, and every card ends in a pile', () => {
  for (const seats of [2, 3, 4]) {
    let now = RUBAMAZZO.begin(seats, true, repeated(`rubamazzo ${String(seats)}`));
    while (!RUBAMAZZO.over(now)) {
      const turn = RUBAMAZZO.turn(now);
      now = turn === null ? RUBAMAZZO.proceed(now) : RUBAMAZZO.play(now, turn, RUBAMAZZO.decide(RUBAMAZZO.table(now, turn), turn, []));
    }
    assert.deepEqual(now.players.flatMap(({ won }) => won).sort((one, other) => one - other), DECK.map(({ id }) => id));
  }
});

test('the server reads a steal and refuses a seat that cannot exist', () => {
  assert.deepEqual(RUBAMAZZO_KIND.parse({ type: 'steal', card: 3, from: 1 }), { type: 'steal', card: 3, from: 1 });
  assert.throws(() => RUBAMAZZO_KIND.parse({ type: 'steal', card: 3, from: 9 }));
});
