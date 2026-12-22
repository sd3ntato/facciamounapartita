import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moved, ordered, towards } from '../src/client/ordering.ts';
import { weight } from '../src/client/scala40/weight.ts';

const suited = (id: number): number => weight(id, 'suit');

test('a hand nobody arranged is sorted', () => {
  assert.deepEqual(ordered([5, 2, 9], suited, null), [2, 5, 9]);
});

test('an arranged hand keeps its order, forgets the cards gone and puts the new ones last', () => {
  assert.deepEqual(ordered([2, 5, 9, 7], suited, [9, 3, 2, 5]), [9, 2, 5, 7]);
});

test('a card moves before another one or to the end', () => {
  assert.deepEqual(moved([1, 2, 3, 4], 4, 2), [1, 4, 2, 3]);
  assert.deepEqual(moved([1, 2, 3, 4], 1, null), [2, 3, 4, 1]);
  assert.throws(() => moved([1, 2], 1, 8));
});

test('a card carried over the hand takes the place of the nearest one, in its row', () => {
  const slots = [1, 2, 3, 4, 5, 6].map((id, at) => ({ id, x: at % 3 * 50, y: at < 3 ? 0 : 60 }));
  const ids = slots.map(({ id }) => id);
  assert.deepEqual(towards(ids, 1, slots, 98, 5), [2, 3, 1, 4, 5, 6]);
  assert.deepEqual(towards(ids, 1, slots, 98, 50), [2, 3, 4, 5, 6, 1]);
  assert.deepEqual(towards(ids, 6, slots, 40, 5), [1, 6, 2, 3, 4, 5]);
  assert.deepEqual(towards(ids, 6, slots, 110, 70), ids);
  assert.deepEqual(towards([1, 2, 7], 7, slots.slice(0, 2), 90, 0), [1, 2, 7]);
  assert.deepEqual(towards([1, 2, 7], 7, slots.slice(0, 2), -10, 0), [7, 1, 2]);
  assert.deepEqual(towards([7], 7, [], 0, 0), [7]);
});
