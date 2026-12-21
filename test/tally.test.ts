import assert from 'node:assert/strict';
import test from 'node:test';
import type { Room } from '../src/game/room.ts';
import { settle } from '../src/game/score.ts';
import { tally } from '../src/game/tally.ts';
import { card, HEARTS, playingGame, seated } from './support.ts';

function room(scores: number[]): Room {
  const players = scores.map(score => ({ ...seated([card(13, HEARTS)], true), score }));
  return {
    size: 4,
    seats: [{ name: 'Anna', token: 'a', account: 'google-anna', bot: false, covered: false }, { name: 'Bea', token: 'b', account: null, bot: false, covered: false }, { name: 'Ciro', token: 'c', account: 'google-ciro', bot: false, covered: false }],
    game: playingGame(players, [], []),
  };
}

test('closing a hand counts a closure for a signed player only', () => {
  const before = room([0, 0, 0]);
  const after = structuredClone(before);
  if (after.game === null) throw new Error('no game');
  settle(after.game, 0);
  assert.deepEqual(tally(before, after), [{ account: 'google-anna', played: 0, won: 0, closed: 1 }]);
  assert.deepEqual(tally(after, after), []);
});

test('the end of a game counts a game for every signed player and a win for the last one in', () => {
  const before = room([0, 95, 95]);
  const after = structuredClone(before);
  if (after.game === null) throw new Error('no game');
  settle(after.game, 0);
  assert.deepEqual(tally(before, after), [
    { account: 'google-anna', played: 1, won: 1, closed: 1 },
    { account: 'google-ciro', played: 1, won: 0, closed: 0 },
  ]);
});
