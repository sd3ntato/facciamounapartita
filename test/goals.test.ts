import assert from 'node:assert/strict';
import test from 'node:test';
import { reached } from '../scripts/goals.ts';

test('what is given fills the first goal, and only then the next', () => {
  assert.deepEqual([0, 10, 25, 60, 500].map(raised => reached(raised, [25, 99])), [[0, 0], [10, 0], [25, 0], [25, 35], [25, 99]]);
});
