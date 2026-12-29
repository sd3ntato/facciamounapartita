import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { DECK } from '../src/game/neapolitan.ts';
import type { Shuffle } from '../src/game/random.ts';
import { declared, openingSweeps } from '../src/scopa/calling.ts';
import { dealable } from '../src/scopa/deal.ts';
import { optionsOf } from '../src/scopa/decide.ts';
import type { Play } from '../src/scopa/moves.ts';
import { CIRULLA } from '../src/scopa/rules.ts';
import { countsOf, settle } from '../src/scopa/score.ts';
import type { Game, Player } from '../src/scopa/state.ts';
import { MATTA, takes } from '../src/scopa/taking.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;

function card(rank: number, suit: number): number {
  return suit * 10 + rank - 1;
}

function player(hand: number[], won: number[] = []): Player {
  return { hand, won, swept: [], bonus: 0, shown: false, score: 0 };
}

function game(players: Player[], lying: number[], stock: number[], matta: number[] = []): Game {
  return { players, quick: false, dealer: players.length - 1, turn: 0, phase: 'play', stock, lying, matta, call: null, take: null, last: null, outcome: null, ready: [] };
}

function stacked(lying: readonly number[], hands: readonly (readonly number[])[]): Shuffle {
  const kept = [...lying, ...hands.flat()];
  const deck = [...DECK.map(({ id }) => id).filter(id => !kept.includes(id)), ...[...hands].reverse().flat(), ...lying];
  return items => deck.map(id => entry(items, id, 'card'));
}

function sorted(options: readonly (readonly number[])[]): number[][] {
  return options.map(option => option.map(id => id % 10 + 1).sort((one, other) => one - other)).sort((one, other) => one.join().localeCompare(other.join()));
}

function played(start: Game, choose: (now: Game) => Play): Game {
  let now = start;
  for (;;) {
    if (CIRULLA.rest(now) !== null) now = CIRULLA.proceed(now);
    else if (CIRULLA.turn(now) === null) return now;
    else now = CIRULLA.play(now, now.turn, choose(now));
  }
}

test('a card takes its rank, every sum that makes it and every group that makes fifteen with it', () => {
  const lying = [card(1, COPPE), card(3, COPPE), card(4, COPPE), card(6, COPPE), card(7, SPADE)];
  const ranks = (id: number): number[][] => sorted(takes({ lying, matta: [] }, id, 'cirulla'));
  assert.deepEqual(ranks(card(1, SPADE)), [[1], [1, 3, 4, 6], [1, 6, 7], [3, 4, 7]]);
  assert.deepEqual(ranks(card(7, BASTONI)), [[1, 3, 4], [1, 6], [1, 7], [3, 4], [7]]);
  assert.deepEqual(sorted(takes({ lying: [card(10, COPPE), card(5, SPADE)], matta: [] }, card(5, DENARI), 'cirulla')), [[10], [5]]);
});

test('the ace takes everything unless another ace lies there, and nothing from an empty table', () => {
  const lying = [card(10, COPPE), card(9, SPADE)];
  assert.deepEqual(sorted(takes({ lying, matta: [] }, card(1, DENARI), 'cirulla')), [[9, 10]]);
  assert.deepEqual(sorted(takes({ lying: [...lying, card(1, COPPE)], matta: [] }, card(1, DENARI), 'cirulla')), [[1]]);
  assert.deepEqual(takes({ lying: [], matta: [] }, card(1, DENARI), 'cirulla'), []);
  assert.deepEqual(takes({ lying: [card(9, SPADE), card(5, SPADE)], matta: [] }, card(1, DENARI), 'cirulla').length, 1);
});

test('a hand under ten is worth three sweeps, three equal cards ten, and the wild seven helps both', () => {
  assert.deepEqual(declared([card(2, SPADE), card(3, SPADE), card(4, COPPE)]), { sweeps: 3, matta: [] });
  assert.equal(declared([card(2, SPADE), card(3, SPADE), card(5, COPPE)]), null);
  assert.deepEqual(declared([card(2, SPADE), card(2, DENARI), card(2, COPPE)]), { sweeps: 10, matta: [] });
  assert.deepEqual(declared([card(9, SPADE), card(9, DENARI), MATTA]), { sweeps: 10, matta: [9] });
  assert.deepEqual(declared([card(3, SPADE), card(4, DENARI), MATTA]), { sweeps: 3, matta: [1, 2] });
  assert.equal(declared([card(5, SPADE), card(4, DENARI), MATTA]), null);
  assert.equal(declared([card(1, SPADE), card(2, SPADE)]), null);
});

test('the first four cards give the dealer a sweep at fifteen and two at thirty', () => {
  assert.equal(openingSweeps([card(1, SPADE), card(4, SPADE), card(5, COPPE), card(5, SPADE)]), 1);
  assert.equal(openingSweeps([card(10, SPADE), card(10, COPPE), card(6, SPADE), card(4, COPPE)]), 2);
  assert.equal(openingSweeps([card(4, SPADE), card(3, SPADE), card(6, SPADE), MATTA]), 1);
  assert.equal(openingSweeps([card(1, SPADE), card(4, SPADE), card(5, COPPE), card(6, SPADE)]), 0);
  assert.deepEqual([dealable([card(1, SPADE), card(1, COPPE), 5, 6], 'cirulla'), dealable([card(1, SPADE), card(10, COPPE), card(10, SPADE), card(10, DENARI)], 'cirulla')], [false, true]);
  const start = CIRULLA.begin(2, false, stacked([card(10, SPADE), card(10, COPPE), card(6, SPADE), card(4, COPPE)], [[card(2, SPADE), card(3, SPADE), card(4, SPADE)], [card(8, DENARI), card(9, DENARI), card(10, DENARI)]]));
  assert.deepEqual([start.phase, start.take?.seat, start.turn], ['taken', 1, 1]);
  const called = CIRULLA.proceed(start);
  assert.deepEqual([called.phase, called.call, called.lying, called.players[1]?.swept.length, called.players[1]?.bonus], ['called', { seat: 0, sweeps: 3 }, [], 1, 1]);
  assert.deepEqual([CIRULLA.table(called, 1).players[0]?.shown.length, CIRULLA.table(called, 0).players[1]?.shown.length], [3, 0]);
  const going = CIRULLA.proceed(called);
  assert.deepEqual([going.phase, going.turn, going.players[0]?.bonus], ['play', 0, 3]);
});

test('the wild seven keeps the value of its declaration until somebody takes it', () => {
  const start = game([player([MATTA, card(3, SPADE), card(4, DENARI)]), player([card(2, BASTONI), card(9, SPADE), card(10, SPADE)])], [card(9, COPPE)], [], [1, 2]);
  assert.throws(() => CIRULLA.play(structuredClone(start), 0, { type: 'lay', card: MATTA, take: [] }), /devi prendere/);
  const empty = CIRULLA.play({ ...structuredClone(start), lying: [] }, 0, { type: 'lay', card: MATTA, take: [] });
  assert.deepEqual([empty.matta, empty.turn], [[2], 1]);
  const taken = CIRULLA.proceed(CIRULLA.play(empty, 1, { type: 'lay', card: card(2, BASTONI), take: [MATTA] }));
  assert.deepEqual([taken.matta, taken.players[1]?.won.length], [[], 2]);
});

test('coins in a row, the three figures and the whole suit are counted apart', () => {
  const coins = (...ranks: number[]): number[] => ranks.map(rank => card(rank, DENARI));
  const [first, second] = countsOf([player([], coins(1, 2, 3, 4, 6)), player([], [...coins(8, 9, 10), card(7, SPADE)])], 'cirulla');
  assert.deepEqual([first?.small, first?.great, second?.small, second?.great], [4, 0, 0, 5]);
  const whole = game([player([], coins(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)), player([], [card(2, SPADE)])], [], []);
  settle(whole, 'cirulla');
  assert.deepEqual([whole.phase, whole.outcome?.winners, whole.outcome?.counts[0]?.small], ['over', [0], 6]);
});

test('bots play whole games that end, and beat who plays at random', () => {
  const random = repeated('careless');
  let ahead = 0;
  for (let round = 0; round < 200; round += 1) {
    const seats = round % 2 === 0 ? 2 : 4;
    const done = played(CIRULLA.begin(seats, true, repeated(`cirulla ${String(round)}`)), now => (now.turn % 2 === 0 ? CIRULLA.decide(CIRULLA.table(now, now.turn), now.turn, []) : entry(random(optionsOf(entry(now.players, now.turn, 'player').hand, now, 'cirulla')), 0, 'option')));
    assert.equal(done.players.reduce((total, { won }) => total + won.length, 0), DECK.length);
    ahead += (done.players[0]?.score ?? 0) - (done.players[1]?.score ?? 0);
  }
  assert.ok(ahead > 500, `${String(ahead)} points in 200 hands`);
});
