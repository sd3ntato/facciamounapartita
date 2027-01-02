import assert from 'node:assert/strict';
import test from 'node:test';
import { GameError } from '../../src/game/errors.ts';
import { me } from '../../src/worker/social/me.ts';
import { keepTastes } from '../../src/worker/social/tastes.ts';
import { NOON, people, world } from './support.ts';

test('the account keeps the tastes, one at a time, and only well-formed ones', async () => {
  const here = await world();
  try {
    await people(here, ['Anna', 'Bea']);
    const anna = (body: Readonly<Record<string, unknown>>) => here.ask('google-Anna', NOON, body);
    assert.deepEqual((await me(anna({}))).tastes, {});
    await keepTastes(anna({ tastes: { french: 'francesi-teatro', theme: 'dark' } }));
    await keepTastes(anna({ tastes: { theme: '', whole: 'yes', other: 'x' } }));
    assert.deepEqual((await me(anna({}))).tastes, { french: 'francesi-teatro', theme: '', whole: 'yes' });
    assert.deepEqual((await me(here.ask('google-Bea', NOON, {}))).tastes, {});
    for (const wrong of ['dark', null, { theme: 1 }, { french: '<b>' }, { french: 'a'.repeat(41) }]) await assert.rejects(keepTastes(anna({ tastes: wrong })), GameError);
    await assert.rejects(keepTastes(here.ask(null, NOON, { tastes: {} })), /prima accedi/u);
  } finally {
    await here.close();
  }
});
