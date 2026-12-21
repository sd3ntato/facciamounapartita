import assert from 'node:assert/strict';
import test from 'node:test';
import { botTurn } from '../src/game/bots.ts';
import { apply } from '../src/game/command.ts';
import type { Room } from '../src/game/room.ts';
import { vacate } from '../src/game/seats.ts';
import { view } from '../src/game/view.ts';
import { filled } from './support.ts';

function names(room: Room): string[] {
  return room.seats.map(seat => seat.name);
}

test('bots take free seats until the game starts and can be sent away', () => {
  const room = filled(['Anna', 'Bot']);
  assert.throws(() => { apply(room, null, { type: 'bot' }); }, /prima siediti/);
  for (const expected of ['Bot 2', 'Bot 3', 'Bot 4', 'Bot 5']) {
    apply(room, 0, { type: 'bot' });
    assert.equal(names(room).at(-1), expected);
  }
  assert.throws(() => { apply(room, 0, { type: 'bot' }); }, /il tavolo è pieno/);
  assert.throws(() => { apply(room, 0, { type: 'dismiss', seat: 1 }); }, /non c’è un bot/);
  apply(room, 0, { type: 'dismiss', seat: 3 });
  assert.deepEqual(names(room), ['Anna', 'Bot', 'Bot 2', 'Bot 4', 'Bot 5']);
  apply(room, 0, { type: 'start' });
  assert.throws(() => { apply(room, 0, { type: 'bot' }); }, /già iniziata/);
  assert.throws(() => { apply(room, 0, { type: 'dismiss', seat: 2 }); }, /già iniziata/);
});

test('bots are always at the table, but leave it when the last person does', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'bot' });
  assert.deepEqual(view(room, 0, new Set([0])).seats.map(seat => seat.online), [true, false, true]);
  vacate(room, index => index === 0);
  assert.deepEqual(names(room), ['Anna', 'Bot']);
  vacate(room, () => false);
  assert.deepEqual(names(room), []);
});

test('the turn is a bot’s only while its seat has to draw or play', () => {
  const room = filled(['Anna']);
  apply(room, 0, { type: 'bot' });
  assert.equal(botTurn(room), null);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  assert.equal(botTurn(room), null);
  room.game.turn = 1;
  assert.equal(botTurn(room), 1);
  room.game.phase = 'scored';
  assert.equal(botTurn(room), null);
});
