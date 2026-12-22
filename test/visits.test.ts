import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameError } from '../src/game/errors.ts';
import { dayOf, happening, isRobot } from '../src/worker/visits.ts';

const VISIT = { view: 'b1c0f3de-6a0f-4a57-9b52-0c3a3a1c2f11', page: '/scala40#', device: 'telefono', kind: 'opened', detail: 'friends 4', value: 0 };

test('a visit is read as it was sent', () => {
  for (const page of ['/', '/scala40', '/scala40#', '/scala40/regole']) assert.deepEqual(happening({ ...VISIT, page }), { ...VISIT, page });
});

test('anything the pages would not send is refused, a table code included', () => {
  for (const changes of [{ view: 'x' }, { page: '/a?b=c' }, { page: '/scala40#-zLygdFSpcZFzp4NF2uJGQ' }, { device: 'tv' }, { kind: 'altro' }, { detail: 'a'.repeat(121) }, { detail: 'a\nb' }, { value: -1 }, { value: 1.5 }, { value: '1' }])
    assert.throws(() => happening({ ...VISIT, ...changes }), GameError, JSON.stringify(changes).slice(0, 60));
  for (const given of [null, 'visita', {}]) assert.throws(() => happening(given), GameError);
});

test('days are counted in Italian time', () => {
  assert.equal(dayOf(Date.parse('2026-12-21T22:59:00Z')), '2026-12-21');
  assert.equal(dayOf(Date.parse('2026-12-21T23:00:00Z')), '2026-12-22');
});

test('robots are recognised', () => {
  assert.equal(isRobot(null), true);
  assert.equal(isRobot('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(isRobot('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/143.0 Mobile Safari/604.1'), false);
});
