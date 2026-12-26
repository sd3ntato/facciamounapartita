import assert from 'node:assert/strict';
import test from 'node:test';
import { afterResuming, startResuming } from '../src/client/resuming.ts';
import { type View } from './support.ts';

const WATCHING: View = { you: null, size: 4, quick: false, daily: null, cup: null, past: 0, seats: [], table: null };
const SEATED: View = { you: 0, size: 4, quick: false, daily: null, cup: null, past: 0, seats: [], table: null };

test('while a seat is being resumed the spectator view is kept aside', () => {
  assert.equal(afterResuming({ type: 'view', view: WATCHING }), WATCHING);
  startResuming();
  assert.equal(afterResuming({ type: 'view', view: WATCHING }), null);
  assert.equal(afterResuming({ type: 'seat', token: 'a' }), null);
  assert.equal(afterResuming({ type: 'view', view: SEATED }), SEATED);
  assert.equal(afterResuming({ type: 'error', message: 'non è il tuo turno' }), null);
});

test('a refused resume shows the view that came first', () => {
  for (const refusal of [{ type: 'seat', token: null }, { type: 'error', message: 'troppe mosse' }] as const) {
    startResuming();
    assert.equal(afterResuming({ type: 'view', view: WATCHING }), null);
    assert.equal(afterResuming(refusal), WATCHING);
    assert.equal(afterResuming({ type: 'view', view: WATCHING }), WATCHING);
  }
});
