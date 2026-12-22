import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moved, ordered } from '../src/client/ordering.ts';
import { weight } from '../src/client/scala40/weight.ts';

const suited = (id: number): number => weight(id, 'suit');

test('a hand nobody arranged is sorted', () => {
  assert.deepEqual(ordered([5, 2, 9], suited, null), [2, 5, 9]);
});

test('an arranged hand keeps its order, forgets the cards gone and puts the new ones last', () => {
  assert.deepEqual(ordered([2, 5, 9, 7], suited, [9, 3, 2, 5]), [9, 2, 5, 7]);
});

test('a card moves before another one or to the end', () => {
  assert.deepEqual(moved([1, 2, 3, 4], [4], 2), [1, 4, 2, 3]);
  assert.deepEqual(moved([1, 2, 3, 4], [1], null), [2, 3, 4, 1]);
  assert.deepEqual(moved([1, 2, 3, 4, 5], [2, 4], null), [1, 3, 5, 2, 4]);
  assert.throws(() => moved([1, 2], [1], 8));
});
