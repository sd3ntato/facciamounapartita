import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { idOf, PLAIN_DECK, type Suit } from '../src/game/french.ts';
import { shufflesOf } from '../src/game/random.ts';
import { pointsIn, TENCIA } from '../src/peppa/cards.ts';
import { newGame, nextHand } from '../src/peppa/deal.ts';
import { decide } from '../src/peppa/decide.ts';
import { collect, perform } from '../src/peppa/play.ts';
import { PEPPA_TENCIA } from '../src/peppa/rules.ts';
import { settle } from '../src/peppa/score.ts';
import type { Game } from '../src/peppa/state.ts';
import { tableView } from '../src/peppa/table.ts';

const [SPADES, HEARTS, DIAMONDS] = [0, 1, 2] as const;

function at(rank: number, suit: Suit): number {
  return idOf({ rank, suit });
}

function start(): Game {
  return newGame(4, false, shufflesOf('peppa'));
}

function holding(...hands: readonly (readonly number[])[]): Game {
  const game = Object.assign(start(), { phase: 'play', turn: 0 });
  game.players.forEach((player, seat) => { player.hand = [...entry(hands, seat, 'hand')]; });
  return game;
}

function passed(game: Game): Game {
  for (let seat = 3; seat >= 0; seat -= 1) perform(game, seat, decide(tableView(game, seat), seat));
  return game;
}

void test('a hand is worth thirty-six points', () => {
  assert.equal(pointsIn(PLAIN_DECK.map(({ id }) => id)), 36);
  assert.equal(pointsIn([TENCIA]), 13);
  assert.deepEqual([1, 13, 12, 11, 10, 2].map(rank => pointsIn([at(rank, HEARTS)])), [5, 4, 3, 2, 1, 1]);
});

void test('three cards go right, then left, then across, and the fourth hand has none', () => {
  let game = start();
  for (const step of [1, 3, 2, 0]) {
    assert.equal(game.step, step);
    assert.equal(game.phase, step === 0 ? 'play' : 'give');
    if (step > 0) {
      const gifts = game.players.map((_, seat) => decide(tableView(game, seat), seat));
      passed(game);
      gifts.forEach((gift, seat) => {
        assert.ok(gift.type === 'give');
        assert.deepEqual(entry(game.players, (seat + step) % 4, 'player').received, gift.cards);
      });
    }
    assert.deepEqual(game.players.map(({ hand }) => hand.length), [13, 13, 13, 13]);
    game = nextHand(Object.assign(game, { phase: 'scored' }), shufflesOf(`mano ${String(step)}`));
  }
  assert.equal(game.step, 1);
});

void test('nobody sees who is given what before everyone has chosen', () => {
  const game = start();
  assert.equal(PEPPA_TENCIA.turn(game), 3);
  assert.equal(tableView(game, 0).turn, 0);
  perform(game, 0, decide(tableView(game, 0), 0));
  assert.equal(tableView(game, 0).given.length, 3);
  assert.deepEqual([tableView(game, 1).given, tableView(game, 1).received], [[], []]);
  assert.throws(() => perform(game, 0, decide(tableView(game, 0), 0)), /hai già scelto/);
  assert.throws(() => perform(game, 1, { type: 'give', cards: entry(game.players, 1, 'player').hand.slice(0, 2) }), /scegli 3 carte/);
});

void test('the suit led is followed and its highest card takes the trick', () => {
  const game = holding([at(10, SPADES)], [at(1, SPADES), at(2, HEARTS)], [at(1, HEARTS)], [TENCIA]);
  perform(game, 0, { type: 'throw', card: at(10, SPADES) });
  assert.throws(() => perform(game, 1, { type: 'throw', card: at(2, HEARTS) }), /devi rispondere a picche/);
  perform(game, 1, { type: 'throw', card: at(1, SPADES) });
  perform(game, 2, { type: 'throw', card: at(1, HEARTS) });
  perform(game, 3, { type: 'throw', card: TENCIA });
  assert.equal(tableView(game, 0).taker, 1);
  collect(game);
  assert.equal(pointsIn(entry(game.players, 1, 'player').won), 18);
});

void test('whoever takes every point scores nothing and the others thirty-six', () => {
  const game = holding([], [], [], []);
  entry(game.players, 2, 'player').won = PLAIN_DECK.map(({ id }) => id);
  settle(game);
  assert.deepEqual([game.outcome?.sweeper, game.players.map(({ score }) => score), game.phase], [2, [36, 36, 0, 36], 'scored']);
});

void test('the game ends at one hundred and the lowest score wins, a tie goes on', () => {
  const ending = (scores: readonly number[]): Game => {
    const game = holding([], [], [], []);
    game.players.forEach((player, seat) => { player.score = entry(scores, seat, 'score'); });
    entry(game.players, 0, 'player').won = [at(3, DIAMONDS)];
    settle(game);
    return game;
  };
  assert.deepEqual(ending([20, 100, 40, 60]).outcome?.winners, [0]);
  assert.deepEqual([ending([20, 100, 20, 60]).phase, ending([20, 99, 40, 60]).phase], ['scored', 'scored']);
});
