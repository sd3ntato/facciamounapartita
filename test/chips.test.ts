import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Act, COUNTER, type Counter, potOf, worthOf } from '../src/chips/counter.ts';

const HERE = { guests: [], online: new Set<number>() };
const START = [10, 6, 4, 2, 0];

function after(...acts: readonly (readonly [number, Act])[]): Counter {
  return acts.reduce((known, [seat, act]) => COUNTER.act(known, seat, act, HERE), COUNTER.seated(COUNTER.seated(COUNTER.begin())));
}

void test('everybody gets the chips chosen at the start, also who comes later', () => {
  const counter = COUNTER.seated(after([0, { type: 'start', start: START }]));
  assert.deepEqual(counter.purses, [START, START, START]);
  assert.equal(worthOf(START), 130);
  assert.equal(COUNTER.act(counter, 1, { type: 'start', start: START }, HERE), counter);
});

void test('chips go in the pot and come back, and who wins takes them all', () => {
  const bet = after([0, { type: 'start', start: START }], [0, { type: 'put', kind: 3 }], [1, { type: 'put', kind: 1 }], [1, { type: 'put', kind: 1 }], [1, { type: 'back', kind: 1 }]);
  assert.deepEqual(bet.stakes, [[0, 0, 0, 1, 0], [0, 1, 0, 0, 0]]);
  assert.deepEqual(potOf(bet), [0, 1, 0, 1, 0]);
  assert.throws(() => COUNTER.act(bet, 0, { type: 'back', kind: 1 }, HERE), /non ce ne sono più/);
  assert.deepEqual(potOf(COUNTER.left(bet, 0)), [0, 1, 0, 1, 0]);
  const won = COUNTER.act(bet, 1, { type: 'take' }, HERE);
  assert.deepEqual([potOf(won), won.purses], [[0, 0, 0, 0, 0], [[10, 6, 4, 1, 0], [10, 6, 4, 3, 0]]]);
});

void test('nobody puts down a chip they do not have, nor takes one that is not there', () => {
  assert.throws(() => after([0, { type: 'start', start: START }], [0, { type: 'put', kind: 4 }]), /non ce ne sono più/);
  assert.throws(() => after([0, { type: 'start', start: START }], [0, { type: 'back', kind: 0 }]), /non ce ne sono più/);
});

void test('a wrong order is refused', () => {
  for (const body of [{ type: 'put', kind: 5 }, { type: 'put' }, { type: 'start', start: [1, 2] }, { type: 'start', start: [0, 0, 0, 0, 0] }, { type: 'start', start: [1, 1, 1, 1, 100] }, { type: 'steal' }]) assert.throws(() => COUNTER.parse(body));
});
