import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_SEATS } from '../src/game/room.ts';
import { POINTER_COLORS } from '../src/pointers.ts';

test('every seat has a pointer colour of its own', () => {
  assert.equal(new Set(POINTER_COLORS).size, MAX_SEATS);
});
