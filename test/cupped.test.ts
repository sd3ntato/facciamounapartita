import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, sit } from '../src/game/command.ts';
import { gathered } from '../src/game/gathering.ts';
import { entry } from '../src/game/errors.ts';
import { SCOPA } from '../src/scopa/rules.ts';

const GUESTS = [{ name: 'Anna', account: 'google-anna' }, { name: 'Bea', account: 'google-bea' }];

function tied() {
  return gathered(SCOPA, GUESTS, 2, { id: 'abcd1234', title: 'Coppa', closed: false });
}

test('the seats of a tournament table stay with who was called', () => {
  const room = tied();
  for (const move of [{ type: 'bot', level: 'easy' }, { type: 'leave' }, { type: 'start' }] as const) assert.throws(() => { apply(SCOPA, room, 0, move, () => true); }, /in un torneo il tavolo non si cambia/u);
  sit(room, null, { type: 'resume', token: entry(room.seats, 0, 'seat').token, session: null }, 'google-ciro', () => true);
  assert.deepEqual(room.seats.map(({ account }) => account), ['google-anna', 'google-bea']);
});

test('after a draw the next hand waits for both, even for who is away', () => {
  const room = tied();
  const { game } = room;
  assert.ok(game !== null);
  const rules = { ...SCOPA, over: () => true };
  apply(rules, room, 0, { type: 'next' }, seat => seat === 0);
  assert.equal(room.seats.length, 2);
  assert.ok(room.game !== null && rules.agreed(room.game, 0) && !rules.agreed(room.game, 1));
});
