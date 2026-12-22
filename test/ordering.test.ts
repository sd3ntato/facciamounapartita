import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moved, ordered } from '../src/client/ordering.ts';

test('a hand nobody arranged is sorted', () => {
  assert.deepEqual(ordered([5, 2, 9], 'suit', null), [2, 5, 9]);
});

test('an arranged hand keeps its order, forgets the cards gone and puts the new ones last', () => {
  assert.deepEqual(ordered([2, 5, 9, 7], 'suit', [9, 3, 2, 5]), [9, 2, 5, 7]);
});

test('a card moves before another one or to the end', () => {
  assert.deepEqual(moved([1, 2, 3, 4], 4, 2), [1, 4, 2, 3]);
  assert.deepEqual(moved([1, 2, 3, 4], 1, null), [2, 3, 4, 1]);
  assert.throws(() => moved([1, 2], 1, 8));
});
