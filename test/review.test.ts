import assert from 'node:assert/strict';
import { test } from 'node:test';
import { named } from '../src/review/naming.ts';
import { gradeOf } from '../src/review/review.ts';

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
