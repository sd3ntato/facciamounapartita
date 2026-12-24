import assert from 'node:assert/strict';
import test from 'node:test';
import { kinOf } from '../src/game/kin.ts';

test('whoever looks for a game is only sent to one with the same cards', () => {
  assert.deepEqual([kinOf('scala40'), kinOf('burraco')], [['burraco'], ['scala40']]);
  assert.deepEqual([kinOf('briscola'), kinOf('scopa'), kinOf('tressette')], [['scopa', 'tressette'], ['briscola', 'tressette'], ['briscola', 'scopa']]);
});
