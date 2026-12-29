import assert from 'node:assert/strict';
import test from 'node:test';
import { presentOn, streakOf } from '../../src/worker/accounts.ts';
import { people, world } from './support.ts';

const HOUR = 60 * 60 * 1000;

test('days in a row are counted in Rome, once each, and the best run stays', async () => {
  const here = await world();
  try {
    await people(here, ['Anna']);
    const play = async (at: number): Promise<number[]> => {
      await presentOn(here.db, 'google-Anna', at).run();
      const { days, best } = await streakOf(here.db, 'google-Anna', at);
      return [days, best];
    };
    const late = Date.UTC(2027, 9, 30, 22, 30);
    assert.deepEqual(await streakOf(here.db, 'google-Anna', late), { days: 0, best: 0 });
    assert.deepEqual(await play(late - HOUR), [1, 1]);
    assert.deepEqual(await play(late), [2, 2]);
    assert.deepEqual(await play(late + 24 * HOUR), [2, 2]);
    assert.deepEqual(await play(late + 25 * HOUR), [3, 3]);
    assert.deepEqual(await streakOf(here.db, 'google-Anna', late + 48 * HOUR), { days: 3, best: 3 });
    assert.deepEqual(await streakOf(here.db, 'google-Anna', late + 73 * HOUR), { days: 0, best: 3 });
    assert.deepEqual(await play(late + 73 * HOUR), [1, 3]);
  } finally {
    await here.close();
  }
});
