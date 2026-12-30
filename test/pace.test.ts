import assert from 'node:assert/strict';
import { test } from 'node:test';
import { othersWatch } from '../src/game/bots.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { apply, filled, type Room } from './support.ts';

function table(turn: number, out: number | null): Room {
  const room = filled(['Anna']);
  for (let bots = 0; bots < 3; bots += 1) apply(room, 0, { type: 'bot', level: 'easy' });
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game.turn = turn;
  room.game.players = room.game.players.map((held, seat) => ({ ...held, out: seat === out }));
  return room;
}

test('a bot waits longer to begin its turn when it follows another bot', () => {
  assert.deepEqual([1, 2, 3].map(seat => othersWatch(SCALA40, table(seat, null), seat)), [false, true, true]);
  const playing = table(2, null);
  assert.ok(playing.game);
  playing.game.phase = 'play';
  assert.equal(othersWatch(SCALA40, playing, 2), false);
});

test('a bot also waits longer when another person has to see what somebody did', () => {
  const room = filled(['Anna', 'Bea']);
  for (let bots = 0; bots < 2; bots += 1) apply(room, 0, { type: 'bot', level: 'easy' });
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game.turn = 2;
  assert.equal(othersWatch(SCALA40, room, 2), true);
});

test('who is out does not come between two players', () => {
  assert.equal(othersWatch(SCALA40, table(2, 1), 2), false);
  assert.equal(othersWatch(SCALA40, table(1, 0), 1), true);
});
