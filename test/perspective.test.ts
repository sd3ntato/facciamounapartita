import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Place } from '../src/geometry.ts';
import { toTable, toView } from '../src/client/perspective.ts';
import { store } from '../src/client/store.ts';

function seat(you: number, count: number): void {
  store.view = { you, size: 4, quick: false, daily: null, cup: null, past: 0, seats: Array.from({ length: count }, (_, index) => ({ name: `p${String(index)}`, online: true, bot: false, covered: false, profile: null })), table: null };
}

function near(actual: Place, expected: Place): void {
  assert.ok(Math.abs(actual.x - expected.x) < 1e-9 && Math.abs(actual.y - expected.y) < 1e-9, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

test('the player across sees my side of the table at the top, mirrored', () => {
  seat(1, 2);
  near(toTable({ x: 0.2, y: 0.9 }), { x: 0.8, y: 0.1 });
});

test('with four players the next seat sees my side on its right', () => {
  seat(0, 4);
  const mine = toTable({ x: 0.5, y: 0.9 });
  seat(1, 4);
  near(toView(mine), { x: 0.9, y: 0.5 });
});

test('turning to the table and back gives the same spot', () => {
  seat(2, 4);
  near(toView(toTable({ x: 0.3, y: 0.7 })), { x: 0.3, y: 0.7 });
});

test('with three players a group dropped in a corner stays where it was dropped', () => {
  seat(1, 3);
  near(toView(toTable({ x: 0.1, y: 0.1 })), { x: 0.1, y: 0.1 });
});
