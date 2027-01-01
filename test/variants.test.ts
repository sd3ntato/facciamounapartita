import assert from 'node:assert/strict';
import test from 'node:test';
import { changes } from '../src/game/elo.ts';
import { entry } from '../src/game/errors.ts';
import type { Shuffle } from '../src/game/random.ts';
import { apply } from '../src/game/command.ts';
import { challenged } from '../src/game/daily.ts';
import type { Room, Seat } from '../src/game/room.ts';
import type { Rules } from '../src/game/rules.ts';
import { DUELS, sizesOf } from '../src/game/seating.ts';
import { verdict } from '../src/game/verdict.ts';
import { optionsOf } from '../src/scopa/decide.ts';
import { ASSO, SCOPA, SCOPONE } from '../src/scopa/rules.ts';
import type { Game as ScopaGame } from '../src/scopa/state.ts';
import { takes } from '../src/scopa/taking.ts';
import { playable } from '../src/tressette/cards.ts';
import { ledIn } from '../src/tressette/play.ts';
import { PERDERE, TRESSETTE } from '../src/tressette/rules.ts';
import { settle, sweeper } from '../src/tressette/score.ts';
import type { Game } from '../src/tressette/state.ts';
import { happening } from '../src/worker/visits.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;

const SEATS = Array.from({ length: 4 }, (_, seat): Seat => ({ name: String(seat), token: '', account: null, profile: null, bot: false, level: null, covered: false }));

function card(rank: number, suit: number): number {
  return suit * 10 + rank - 1;
}

function laid(hand: number[], lying: number[]): ScopaGame {
  return { players: [{ hand, won: [], swept: [], bonus: 0, shown: false, score: 0 }, { hand: [card(2, BASTONI)], won: [], swept: [], bonus: 0, shown: false, score: 0 }], quick: false, dealer: 1, turn: 0, phase: 'play', stock: [], lying, matta: [], call: null, take: null, last: null, outcome: null, ready: [] };
}

function trickless(won: number[][], scores: number[], quick: boolean): Game {
  return { players: won.map((cards, seat) => ({ hand: [], won: cards, called: 0, score: entry(scores, seat, 'score') })), quick, dealer: 0, turn: 0, phase: 'play', stock: [], trick: [], drawn: [], calls: [], outcome: null, ready: [] };
}

function ended<G, P, T>(rules: Rules<G, P, T>, seats: number, quick: boolean, shuffle: Shuffle, play: (game: G, seat: number) => P): G {
  let game = rules.begin(seats, quick, shuffle);
  while (!rules.over(game)) {
    const turn = rules.turn(game);
    if (rules.rest(game) !== null) game = rules.proceed(game);
    else if (turn === null) game = rules.next(game, shuffle);
    else game = rules.play(game, turn, play(game, turn));
  }
  return game;
}

test('the ace takes the whole table, only another ace if there is one, and nothing from an empty one', () => {
  const lying = [card(4, COPPE), card(6, SPADE), card(10, BASTONI)];
  assert.deepEqual(takes({ lying, matta: [] }, card(1, DENARI), 'asso-piglia-tutto'), [lying]);
  assert.deepEqual(takes({ lying, matta: [] }, card(1, DENARI), 'scopa'), []);
  assert.deepEqual(takes({ lying: [...lying, card(1, COPPE)], matta: [] }, card(1, DENARI), 'asso-piglia-tutto'), [[card(1, COPPE)]]);
  assert.deepEqual(takes({ lying: [], matta: [] }, card(1, DENARI), 'asso-piglia-tutto'), []);
  assert.deepEqual(takes({ lying, matta: [] }, card(10, DENARI), 'asso-piglia-tutto'), [[card(10, BASTONI)]]);
});

test('taking everything with the ace is a sweep, and leaving it all there is refused', () => {
  const lying = [card(4, COPPE), card(9, SPADE)];
  const start = laid([card(1, DENARI), card(5, DENARI)], lying);
  assert.throws(() => ASSO.play(structuredClone(start), 0, { type: 'lay', card: card(1, DENARI), take: [] }), /devi prendere/);
  assert.throws(() => ASSO.play(structuredClone(start), 0, { type: 'lay', card: card(1, DENARI), take: [card(4, COPPE)] }), /non puoi prendere/);
  const taken = ASSO.play(start, 0, { type: 'lay', card: card(1, DENARI), take: [...lying] });
  assert.equal(taken.take?.sweep, card(1, DENARI));
  assert.deepEqual([ASSO.table(taken, 0).game, SCOPA.table(taken, 0).game], ['asso-piglia-tutto', 'scopa']);
});

test('the losing hand is always worth eleven, and the last trick pays what the others leave', () => {
  const game = trickless([[card(1, 0), card(1, 1), card(1, 2), card(3, 0)], [card(1, 3), card(3, 1)], [card(3, 2), card(3, 3), card(2, 0), card(2, 1), card(2, 2)], []], [0, 0, 0, 0], false);
  settle(game, 1, 'tressette-a-perdere');
  assert.deepEqual(game.outcome?.counts.map(({ points }) => points), [3, 7, 1, 0]);
  assert.deepEqual([game.phase, sweeper(game.outcome.counts)], ['scored', null]);
});

test('who takes every point writes none and gives eleven to each of the others', () => {
  const game = trickless([[card(1, 0), card(1, 1), card(1, 2)], [card(3, 3)], [], [card(2, 0), card(2, 1)]], [0, 0, 0, 0], true);
  settle(game, 0, 'tressette-a-perdere');
  assert.deepEqual(game.outcome?.counts.map(({ points }) => points), [0, 11, 11, 11]);
  assert.deepEqual([sweeper(game.outcome.counts), game.outcome.winners], [0, [0]]);
});

test('at twenty-one the fewest points win, and a tie at the bottom plays another hand', () => {
  const after = (scores: number[]): Game => {
    const game = trickless([[card(1, 0)], [card(1, 1)], [card(1, 2)], []], scores, false);
    settle(game, 3, 'tressette-a-perdere');
    return game;
  };
  assert.deepEqual([after([20, 5, 9, 0]).phase, after([20, 5, 9, 0]).outcome?.winners], ['over', [1]]);
  assert.deepEqual([after([20, 5, 5, 0]).phase, after([19, 5, 9, 0]).phase], ['scored', 'scored']);
});

test('in a single losing hand whoever is level at the bottom wins together, and gains on the others', () => {
  const game = trickless([[card(1, 0)], [card(1, 1)], [card(1, 2), card(1, 3), card(3, 0), card(3, 1), card(3, 2)], []], [0, 0, 0, 0], true);
  settle(game, 3, 'tressette-a-perdere');
  assert.deepEqual([game.outcome?.counts.map(({ points }) => points), game.phase, game.outcome?.winners], [[1, 1, 3, 6], 'over', [0, 1]]);
  assert.deepEqual(changes(verdict('tressette-a-perdere', SEATS, [0, 1]), SEATS, [1500, 1500, 1500, 1500]), [11, 11, -11, -11]);
});

test('in four each plays alone, without calls', () => {
  assert.equal(verdict('tressette-a-perdere', SEATS, [2]).length, 4);
  const game = ended(PERDERE, 4, true, repeated('alone'), (now, seat) => PERDERE.decide(PERDERE.table(now, seat), seat, []));
  assert.ok(game.players.every(({ called }) => called === 0));
  assert.equal(game.outcome?.counts.reduce((total, { points }) => total + points, 0), 11);
});

test('scopone deals every card, leaves the table empty and ends at twenty-one', () => {
  const start = SCOPONE.begin(4, false, repeated('scopone'));
  assert.deepEqual([start.players.map(({ hand }) => hand.length), start.lying, start.stock], [[10, 10, 10, 10], [], []]);
  const game = ended(SCOPONE, 4, false, repeated('scopone'), (now, seat) => SCOPONE.decide(SCOPONE.table(now, seat), seat, []));
  assert.ok(Math.max(...SCOPONE.scores(game)) >= 21);
  assert.equal(SCOPONE.winners(game).length, 2);
  const hand = ended(SCOPONE, 4, true, repeated('one hand'), (now, seat) => SCOPONE.decide(SCOPONE.table(now, seat), seat, []));
  assert.equal(hand.players.reduce((total, { won }) => total + won.length, 0), 40);
});

test('a table only starts with the seats its game is played with', () => {
  const seated = <G>(count: number): Room<G> => ({ size: 4, quick: false, daily: null, cup: null, past: 0, seats: SEATS.slice(0, count), game: null, recording: null, hands: [] });
  const begin = <G, P, T>(rules: Rules<G, P, T>, count: number) => (): void => { apply(rules, seated(count), 0, { type: 'start' }, () => true); };
  assert.throws(begin(SCOPONE, 3), /servono almeno 4 giocatori/);
  assert.throws(begin(TRESSETTE, 3), /si gioca in 2 o in 4/);
  assert.throws(begin(SCOPA, 1), /servono almeno 2 giocatori/);
  for (const [start] of [[begin(SCOPONE, 4)], [begin(SCOPA, 3)], [begin(TRESSETTE, 2)]] as const) assert.doesNotThrow(start);
  assert.throws(() => { apply(SCOPONE, seated(1), 0, { type: 'size', size: 2 }, () => true); }, /servono almeno 4/);
  assert.deepEqual([sizesOf('scopone-scientifico'), sizesOf('scopa'), DUELS.includes('scopone-scientifico')], [[4], [2, 3, 4], false]);
  assert.equal(challenged(SCOPONE, { name: 'Anna', account: null }, { id: 'x', day: '2026-12-28', seed: 'a', shuffles: 0 }, false).seats.length, 4);
});

test('both easy bots beat who plays at random', () => {
  const random = repeated('random');
  let taken = 0;
  for (let round = 0; round < 200; round += 1) {
    const { outcome } = ended(PERDERE, round % 2 === 0 ? 2 : 4, true, repeated(`deal ${String(round)}`), (now, seat) => (seat === 0 ? PERDERE.decide(PERDERE.table(now, seat), seat, []) : { type: 'throw' as const, card: entry(random(playable(entry(now.players, seat, 'player').hand, ledIn(now.trick))), 0, 'card') }));
    taken += (outcome?.counts[0]?.points ?? 0) - (outcome?.counts[1]?.points ?? 0);
  }
  assert.ok(taken < -300, `${String(taken)} points more than the random player in 200 hands`);
  let ahead = 0;
  for (let round = 0; round < 200; round += 1) {
    const { players } = ended(ASSO, 2, true, repeated(`deal ${String(round)}`), (now, seat) => (seat === 0 ? ASSO.decide(ASSO.table(now, seat), seat, []) : entry(random(optionsOf(entry(now.players, seat, 'player').hand, now, 'asso-piglia-tutto')), 0, 'option')));
    ahead += (players[0]?.score ?? 0) - (players[1]?.score ?? 0);
  }
  assert.ok(ahead > 200, `${String(ahead)} points in 200 hands`);
});

test('a visit to a page with a dash is counted', () => {
  const visit = { view: '00000000-0000-0000-0000-000000000000', page: '/tressette-a-perdere#', device: 'telefono', kind: 'entered', detail: '', value: 0 };
  assert.equal(happening(visit).page, '/tressette-a-perdere#');
});
