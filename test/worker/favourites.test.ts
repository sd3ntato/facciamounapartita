import assert from 'node:assert/strict';
import test from 'node:test';
import { GameError } from '../../src/game/errors.ts';
import { keepFavourites } from '../../src/worker/social/favourites.ts';
import { me } from '../../src/worker/social/me.ts';
import { NOON, people, world } from './support.ts';

test('the favourites follow the account, and only well-formed ones are kept', async () => {
  const here = await world();
  try {
    await people(here, ['Anna', 'Bea']);
    const anna = (body: Readonly<Record<string, unknown>>) => here.ask('google-Anna', NOON, body);
    assert.equal((await me(anna({}))).favourites, null);
    await keepFavourites(anna({ favourites: ['solitario/spider', 'scopa'] }));
    assert.deepEqual((await me(anna({}))).favourites, ['solitario/spider', 'scopa']);
    assert.equal((await me(here.ask('google-Bea', NOON, {}))).favourites, null);
    for (const wrong of ['scopa', ['<b>'], [1], Array.from({ length: 81 }, () => 'scopa')]) await assert.rejects(keepFavourites(anna({ favourites: wrong })), GameError);
    await assert.rejects(keepFavourites(here.ask(null, NOON, { favourites: [] })), /prima accedi/u);
  } finally {
    await here.close();
  }
});
