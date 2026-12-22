import assert from 'node:assert/strict';
import { test } from 'node:test';
import { outside } from '../src/client/scala40/packing.ts';

const ROCK = { x: 100, y: 100, w: 50, h: 80 };

test('a group on the piles island moves to the nearest free side', () => {
  assert.deepEqual(outside({ x: 110, y: 150, w: 40, h: 40 }, ROCK, 400, 400), { x: 110, y: 190, w: 40, h: 40 });
  assert.deepEqual(outside({ x: 70, y: 110, w: 40, h: 40 }, ROCK, 400, 400), { x: 50, y: 110, w: 40, h: 40 });
});

test('a group clear of the island stays where it is', () => {
  assert.deepEqual(outside({ x: 300, y: 300, w: 40, h: 40 }, ROCK, 400, 400), { x: 300, y: 300, w: 40, h: 40 });
});

test('the island pushes a group only to sides inside the table', () => {
  assert.deepEqual(outside({ x: 110, y: 150, w: 40, h: 40 }, ROCK, 400, 200), { x: 160, y: 150, w: 40, h: 40 });
});
