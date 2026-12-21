import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, sit } from '../src/game/command.ts';
import { stand } from '../src/game/seats.ts';
import { filled } from './support.ts';

test('a Google account gets its seat back from any device, even mid game', () => {
  const room = filled(['Anna']);
  assert.equal(sit(room, null, { type: 'join', name: 'Bea', session: 'signed' }, 'google-bea'), 1);
  apply(room, 0, { type: 'start' });
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-bea'), 1);
  assert.equal(sit(room, null, { type: 'join', name: 'Bea', session: 'signed' }, 'google-bea'), 1);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-ciro'), null);
});

test('leaving before the game frees the seat, leaving during it keeps the seat', () => {
  const room = filled(['Anna', 'Bea', 'Ciro']);
  assert.equal(stand(room, 1), true);
  assert.deepEqual(room.seats.map(held => held.name), ['Anna', 'Ciro']);
  apply(room, 0, { type: 'start' });
  assert.equal(stand(room, 1), false);
  assert.equal(room.seats.length, 2);
});

test('signing in while seated ties the seat to the account', () => {
  const room = filled(['Anna', 'Bea']);
  assert.equal(sit(room, 0, { type: 'resume', token: null, session: 'signed' }, 'google-anna'), 0);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-anna'), 0);
  assert.throws(() => sit(room, 1, { type: 'resume', token: null, session: 'signed' }, 'google-anna'), /già seduto a questo tavolo/);
});
