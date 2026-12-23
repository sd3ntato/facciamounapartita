import assert from 'node:assert/strict';
import test from 'node:test';
import { fleeting } from '../src/game/laid.ts';
import { Budget, MESSAGES, TALKS } from '../src/worker/budget.ts';

test('an address may send sixty messages a second, then it is cut off until the next second', () => {
  const budget = new Budget(MESSAGES);
  const sent = Array.from({ length: 61 }, () => budget.overspent('203.0.113.7', 1000));
  assert.deepEqual([sent.slice(0, 60).every(over => !over), sent.at(-1)], [true, true]);
  assert.equal(budget.overspent('203.0.113.7', 2000), false);
  assert.equal(budget.overspent('203.0.113.8', 1000), false);
  assert.equal(new Budget(MESSAGES).overspent('203.0.113.7', 1000), false);
});

test('a seat may say eight things in five seconds', () => {
  const talks = new Budget(TALKS);
  assert.deepEqual(Array.from({ length: 9 }, () => talks.overspent('0', 1000)).indexOf(true), 8);
  assert.equal(talks.overspent('0', 6000), false);
});

test('only lasting moves of a slide are stored', () => {
  const at = { x: 0.5, y: 0.5 };
  assert.deepEqual([fleeting({ type: 'place', meld: 0, at, live: true }), fleeting({ type: 'place', meld: 0, at, live: false }), fleeting({ type: 'draw' })], [true, false, false]);
});
