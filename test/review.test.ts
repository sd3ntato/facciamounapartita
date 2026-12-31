import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isRedThree } from '../src/canasta/meld.ts';
import { CANASTA_RULES } from '../src/canasta/rules.ts';
import { shufflesOf } from '../src/game/random.ts';
import { named } from '../src/review/naming.ts';
import { gradeOf } from '../src/review/review.ts';
import { CANASTA_STUDY } from '../src/review/studies.ts';

void test('a loss within the noise is not blamed', () => {
  assert.equal(gradeOf(0, 1, 10, true), 'best');
  assert.equal(gradeOf(1, 1, 10, false), 'good');
  assert.equal(gradeOf(2, 0.5, 10, false), 'inaccurate');
  assert.equal(gradeOf(4, 0.5, 10, false), 'mistake');
});

void test('a move is told by its cards and its amount', () => {
  assert.deepEqual(named({ type: 'lay', card: 3, take: [1, 2] }), { type: 'lay', cards: [3, 1, 2], amount: null });
  assert.deepEqual(named({ type: 'raise', by: 5 }), { type: 'raise', cards: [], amount: 5 });
  assert.deepEqual(named({ type: 'stage', groups: [{ cards: [4, 5] }, { cards: [6] }] }).cards, [4, 5, 6]);
});

void test('a guessed canasta deal never leaves a red three in a hand', () => {
  for (let seed = 0; seed < 40; seed += 1) {
    const game = CANASTA_RULES.begin(4, false, shufflesOf(`deal ${String(seed)}`));
    CANASTA_STUDY.veil(game, 0, `guess ${String(seed)}`);
    assert.ok(!game.players.some(({ hand }) => hand.some(isRedThree)));
    assert.equal(new Set([...game.stock, ...game.players.flatMap(({ hand }) => hand)]).size, game.stock.length + game.players.reduce((sum, { hand }) => sum + hand.length, 0));
  }
});
