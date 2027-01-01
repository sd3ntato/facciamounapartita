import assert from 'node:assert/strict';
import test from 'node:test';
import { settle } from '../src/scala40/score.ts';
import { card, HEARTS, playingGame, type Room, seated, tally } from './support.ts';

function room(scores: number[]): Room {
  const players = scores.map(score => ({ ...seated([card(13, HEARTS)], true), score }));
  return {
    size: 4, quick: false, daily: null, cup: null, past: 0,
    seats: [{ name: 'Anna', token: 'a', account: 'google-anna', bot: false, level: null, covered: false, profile: null }, { name: 'Bea', token: 'b', account: null, bot: false, level: null, covered: false, profile: null }, { name: 'Ciro', token: 'c', account: 'google-ciro', bot: false, level: null, covered: false, profile: null }],
    game: playingGame(players, [], []),
    recording: null, hands: [],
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
