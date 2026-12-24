import assert from 'node:assert/strict';
import test from 'node:test';
import { KIN } from '../src/game/kin.ts';

test('whoever looks for a game is only sent to one with the same cards', () => {
  assert.deepEqual(KIN, { scala40: 'burraco', burraco: 'scala40', briscola: 'scopa', scopa: 'briscola' });
});
