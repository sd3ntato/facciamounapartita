import assert from 'node:assert/strict';
import test from 'node:test';
import type { Tally } from '../../src/game/rules.ts';
import { count, presentOn, streakOf } from '../../src/worker/accounts.ts';
import type { Board } from '../../src/worker/board.ts';
import { emptyRoom } from '../../src/worker/keeping.ts';
import { NOON, people, world } from './support.ts';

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

test('the day counts for who finishes the game, not for who left it to a bot', async () => {
  const here = await world();
  try {
    const names = ['Anna', 'Bea', 'Ciro'];
    await people(here, names);
    const tally = (): Tally[] => names.map((name, seat) => ({ account: `google-${name}`, played: seat < 2 ? 1 : 0, won: 0, closed: 0 }));
    const seats = names.map((name, seat) => ({ name, token: '', account: `google-${name}`, profile: null, bot: false, level: null, covered: seat === 1 }));
    const room = { ...emptyRoom(4), seats };
    await count({ env: here.ask(null, NOON, {}).env, kind: { name: 'scopa', rules: { tally } }, room } as unknown as Board<unknown, unknown, unknown>, room);
    const days = await Promise.all(names.map(async name => (await streakOf(here.db, `google-${name}`, Date.now())).days));
    assert.deepEqual(days, [1, 0, 0]);
  } finally {
    await here.close();
  }
});
