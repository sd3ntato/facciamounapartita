import assert from 'node:assert/strict';
import test from 'node:test';
import { secretOf, sit } from '../src/game/command.ts';
import { vacate } from '../src/game/seats.ts';
import { apply, filled } from './support.ts';

test('a Google account gets its seat back from any device, even mid game', () => {
  const room = filled(['Anna']);
  assert.equal(sit(room, null, { type: 'join', name: 'Bea', session: 'signed' }, 'google-bea', () => true), 1);
  apply(room, 0, { type: 'start' });
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-bea', () => true), 1);
  assert.equal(sit(room, null, { type: 'join', name: 'Bea', session: 'signed' }, 'google-bea', () => true), 1);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-ciro', () => true), null);
});

test('leaving before the game frees the seat, leaving during it keeps the seat', () => {
  const room = filled(['Anna', 'Bea', 'Ciro']);
  apply(room, 1, { type: 'leave' });
  assert.deepEqual(room.seats.map(held => held.name), ['Anna', 'Ciro']);
  apply(room, 0, { type: 'start' });
  apply(room, 1, { type: 'leave' });
  vacate(room, seat => seat !== 1);
  assert.equal(room.seats.length, 2);
});

test('who is away before the game keeps the seat, and takes it back by name from another browser', () => {
  const room = filled(['Anna', 'Bea']);
  const before = secretOf(room, 0);
  assert.throws(() => sit(room, null, { type: 'join', name: 'anna', session: null }, null, () => true), /già al tavolo/);
  assert.equal(sit(room, null, { type: 'join', name: 'anna', session: null }, null, seat => seat !== 0), 0);
  assert.notEqual(secretOf(room, 0), before);
  assert.deepEqual(room.seats.map(held => held.name), ['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  assert.throws(() => sit(room, null, { type: 'join', name: 'Anna', session: null }, null, seat => seat !== 0), /già iniziata/);
});

test('starting twice changes nothing', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  const started = structuredClone(room);
  apply(room, 1, { type: 'start' });
  assert.deepEqual(room, started);
});

test('signing in while seated ties the seat to the account', () => {
  const room = filled(['Anna', 'Bea']);
  assert.equal(sit(room, 0, { type: 'resume', token: null, session: 'signed' }, 'google-anna', () => true), 0);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-anna', () => true), 0);
  assert.throws(() => sit(room, 1, { type: 'resume', token: null, session: 'signed' }, 'google-anna', () => true), /già seduto a questo tavolo/);
});

test('a device keeps its own seat when its account already sits elsewhere', () => {
  const room = filled(['Anna', 'Bea', 'Ciro']);
  sit(room, 0, { type: 'resume', token: null, session: 'signed' }, 'google-anna', () => true);
  assert.equal(sit(room, null, { type: 'resume', token: secretOf(room, 2), session: 'signed' }, 'google-anna', () => true), 2);
  assert.equal(sit(room, null, { type: 'resume', token: secretOf(room, 1), session: 'signed' }, 'google-bea', () => true), 1);
  assert.deepEqual(room.seats.map(held => held.account), ['google-anna', 'google-bea', null]);
});
