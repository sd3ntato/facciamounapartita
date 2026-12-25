import assert from 'node:assert/strict';
import test from 'node:test';
import { COUNTS, ZONES } from '../src/studying.ts';
import { played } from '../src/worker/plays.ts';

const ID = 'b1c0f3de-6a0f-4a57-9b52-0c3a3a1c2f11';
const ZONED = Object.fromEntries(ZONES.map(zone => [zone, 1]));
const GIVEN = { id: ID, view: ID, page: '/scopa#', device: 'telefono', counts: Object.fromEntries(COUNTS.map(count => [count, 2])), taps: ZONED, empty: ZONED, hover: ZONED, last: 'empty hand', refusal: '', refusals: { 'prima devi aprire': 2 }, attempts: ['attach 6 > 8 9 10'], score: '3 punti / 5 punti' };

test('a game is counted as it was sent, and nothing more', () => {
  assert.deepEqual(played(GIVEN), GIVEN);
  assert.deepEqual(played({ ...GIVEN, name: 'Anna', counts: { ...GIVEN.counts, name: 'Anna' } }), GIVEN);
});

test('a game the page would not send is refused', () => {
  for (const changes of [{ id: 'x' }, { page: '/scopa#codice' }, { counts: {} }, { taps: { ...ZONED, hand: -1 } }, { hover: null }, { refusals: { 'a\nb': 1 } }, { refusals: { a: -1 } }, { refusals: Object.fromEntries(Array.from({ length: 41 }, (_, index) => [String(index), 1])) }, { attempts: ['a\nb'] }, { attempts: Array.from({ length: 13 }, () => 'lay 1') }, { last: 'a\nb' }]) assert.throws(() => played({ ...GIVEN, ...changes }), JSON.stringify(changes));
});
