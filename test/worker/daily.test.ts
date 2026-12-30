import assert from 'node:assert/strict';
import test from 'node:test';
import { rankingOf, todayOf, vouch } from '../../src/worker/daily.ts';
import { deleteAccount, saveProfile } from '../../src/worker/social/profiles.ts';
import { AVATARS } from '../../src/social.ts';
import { NOON, people, type World, world } from './support.ts';

const DAY = '2027-01-10';

async function finished({ db }: World, id: string, name: string | null, margin: number): Promise<void> {
  await db.prepare('INSERT INTO results (id, game, day, at, name, own, other, margin) VALUES (?, ?, ?, ?, ?, ?, 0, ?)').bind(id, 'scopa', DAY, NOON, name, margin, margin).run();
}

async function seen({ db }: World, id: string): Promise<(string | null)[][]> {
  const { best } = await rankingOf(db, 'scopa', { id, day: DAY });
  return best.map(({ name, avatar }) => [name, avatar]);
}

test('a result shown with a profile follows the profile, and a written name stays a name', async () => {
  const here = await world();
  try {
    const { db, ask } = here;
    await people(here, ['Anna', 'Bea']);
    await finished(here, 'one', null, 30);
    await finished(here, 'two', 'Anna', 20);
    await finished(here, 'three', null, 10);
    assert.deepEqual(await seen(here, 'three'), [['Anna', null]]);
    await vouch(db, { id: 'one', day: DAY }, 'google-Anna', NOON);
    assert.deepEqual(await seen(here, 'three'), [['Anna', AVATARS[0]], ['Anna', null]]);
    await saveProfile(ask('google-Anna', NOON, { name: 'Annina', avatar: AVATARS[1] }));
    const { name, place, players, best } = await rankingOf(db, 'scopa', { id: 'one', day: DAY });
    assert.deepEqual([name, place, players, best[0]?.name, best[0]?.avatar, best[0]?.yours], ['Annina', 1, 3, 'Annina', AVATARS[1], true]);
    await deleteAccount(ask('google-Anna', NOON, {}));
    assert.deepEqual(await seen(here, 'three'), [['Anna', null]]);
  } finally {
    await here.close();
  }
});

test('a result appears by itself under a profile, once a day in each game, and never after its names are gone', async () => {
  const here = await world();
  try {
    const { db } = here;
    await people(here, ['Anna']);
    await db.prepare('INSERT INTO accounts (id) VALUES (?)').bind('google-Nobody').run();
    await finished(here, 'one', null, 30);
    await finished(here, 'two', null, 20);
    const [one, two] = [{ id: 'one', day: DAY }, { id: 'two', day: DAY }];
    await vouch(db, one, null, NOON);
    await vouch(db, one, 'google-Nobody', NOON);
    await vouch(db, one, 'google-Anna', NOON + 8 * 86_400_000);
    assert.deepEqual(await seen(here, 'two'), []);
    await vouch(db, one, 'google-Anna', NOON);
    await vouch(db, one, 'google-Anna', NOON);
    await vouch(db, two, 'google-Anna', NOON);
    assert.deepEqual(await seen(here, 'two'), [['Anna', AVATARS[0]]]);
  } finally {
    await here.close();
  }
});

test('the ranking of today is told only to who says how the challenge ended', async () => {
  const here = await world();
  try {
    const { db, ask } = here;
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    for (const [id, name, margin] of [['one', 'Anna', 30], ['two', null, 20], ['three', 'Bea', 10]] as const) await db.prepare("INSERT INTO results (id, game, day, at, name, own, other, margin) VALUES (?, 'scopa', ?, 0, ?, ?, 0, ?)").bind(id, today, name, margin, margin).run();
    const told = (query: string): ReturnType<typeof todayOf> => todayOf(new Request(`https://here.test/${query}`), ask(null, NOON, {}).env, 'scopa');
    assert.deepEqual(await told(''), { day: today, players: 3, place: null, best: [] });
    const { place, best } = await told('?margin=20');
    assert.deepEqual([place, best.map(({ name, place: at }) => [name, at])], [2, [['Anna', 1], ['Bea', 3]]]);
  } finally {
    await here.close();
  }
});
