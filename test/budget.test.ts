import assert from 'node:assert/strict';
import test from 'node:test';
import { overspent } from '../src/worker/budget.ts';

test('a socket may send forty messages a second, then it is cut off until the next second', () => {
  const socket = {} as unknown as WebSocket;
  const sent = Array.from({ length: 41 }, () => overspent(socket, 1000));
  assert.deepEqual([sent.slice(0, 40).every(over => !over), sent.at(-1)], [true, true]);
  assert.equal(overspent(socket, 2000), false);
});
