import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { cardAt } from '../src/game/neapolitan.ts';
import { shufflesOf } from '../src/game/random.ts';
import { newGame } from '../src/petrangola/deal.ts';
import { worthOf } from '../src/petrangola/hands.ts';
import { perform, proceed } from '../src/petrangola/play.ts';
import { TRENTUNO } from '../src/petrangola/rules.ts';
import type { Game } from '../src/petrangola/state.ts';
import { tableView } from '../src/petrangola/table.ts';

const [DENARI, COPPE, SPADE] = [0, 1, 2] as const;

function start(quick: boolean, ...hands: readonly (readonly number[])[]): Game {
  const game = newGame(hands.length, quick, shufflesOf('petrangola'));
  game.players.forEach((player, seat) => { player.hand = [...entry(hands, seat, 'hand')]; });
  return perform(game, game.dealer, { type: 'keep' });
}

const LOW = [cardAt(2, DENARI), cardAt(3, COPPE), cardAt(4, SPADE)];
const HIGH = [cardAt(10, DENARI), cardAt(9, DENARI), cardAt(4, COPPE)];

void test('three aces beat a run, a run beats three of a kind, that beats points', () => {
  const values = [[cardAt(1, 0), cardAt(1, 1), cardAt(1, 2)], [cardAt(1, 0), cardAt(10, 0), cardAt(9, 0)], [cardAt(4, 0), cardAt(3, 0), cardAt(2, 0)], [cardAt(2, 0), cardAt(2, 1), cardAt(2, 2)], [cardAt(10, 0), cardAt(10, 1), cardAt(10, 2)], [cardAt(1, 0), cardAt(10, 0), cardAt(8, 0)]].map(hand => worthOf(hand).value);
  assert.deepEqual([...values].sort((a, b) => b - a), values);
  assert.deepEqual([worthOf(HIGH).points, worthOf([cardAt(1, 0), cardAt(10, 0), cardAt(8, 0)]).points], [20, 31]);
});

void test('only the dealer sees the middle before choosing', () => {
  const game = newGame(3, false, shufflesOf('monte'));
  assert.deepEqual([tableView(game, 0).monte, tableView(game, null).monte], [null, null]);
  const [own, monte] = [entry(game.players, 2, 'player').hand, game.monte];
  assert.deepEqual(tableView(game, 2).monte, monte);
  perform(game, 2, { type: 'switch' });
  assert.deepEqual([entry(game.players, 2, 'player').hand, game.monte, game.turn], [monte, own, 0]);
});

void test('after a knock everybody else has one more turn', () => {
  const game = start(false, HIGH, LOW, LOW);
  assert.throws(() => perform(game, 0, { type: 'rest' }), /devi cambiare almeno una carta/);
  perform(game, 0, { type: 'knock' });
  assert.throws(() => perform(game, 1, { type: 'knock' }), /ha già bussato qualcuno/);
  perform(game, 1, { type: 'rest' });
  assert.equal(game.phase, 'play');
  perform(game, 2, { type: 'rest' });
  assert.deepEqual([game.phase, game.result?.lowest, game.players.map(({ lives }) => lives)], ['shown', [1, 2], [3, 2, 2]]);
});

void test('as many cards go to the middle as are taken, and all three count as a knock', () => {
  const game = start(false, HIGH, LOW);
  const [first, second] = game.monte;
  assert.ok(first !== undefined && second !== undefined);
  assert.throws(() => perform(game, 0, { type: 'barter', cards: [entry(HIGH, 0, 'card')], take: [first, second] }), /tante carte tue quante ne prendi/);
  perform(game, 0, { type: 'barter', cards: [entry(HIGH, 2, 'card')], take: [first] });
  assert.ok(entry(game.players, 0, 'player').hand.includes(first) && game.monte.includes(entry(HIGH, 2, 'card')));
  perform(game, 1, { type: 'barter', cards: [...LOW], take: [...game.monte] });
  assert.equal(game.knocker, 1);
});

void test('a hand that would put everybody out does not count, and three aces earn a chip', () => {
  const even = start(true, LOW, LOW);
  perform(even, 0, { type: 'knock' });
  perform(even, 1, { type: 'rest' });
  assert.deepEqual([even.result?.counts, proceed(even).phase], [false, 'peek']);
  const aces = start(false, [cardAt(1, 0), cardAt(1, 1), cardAt(1, 2)], LOW);
  perform(aces, 0, { type: 'knock' });
  perform(aces, 1, { type: 'rest' });
  assert.deepEqual(aces.players.map(({ lives }) => lives), [4, 2]);
});

void test('every game between bots ends with one player left', () => {
  for (const seats of [2, 3, 4]) for (let round = 0; round < 40; round += 1) {
    let game = TRENTUNO.begin(seats, false, shufflesOf(`${String(seats)} ${String(round)}`));
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 5000, 'the game never ends');
      const turn = TRENTUNO.turn(game);
      game = turn === null ? TRENTUNO.proceed(game) : TRENTUNO.play(game, turn, TRENTUNO.decide(TRENTUNO.table(game, turn), turn, []));
    }
    assert.equal(game.players.filter(({ lives }) => lives > 0).length, 1);
  }
});
