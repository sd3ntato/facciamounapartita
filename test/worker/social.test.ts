import assert from 'node:assert/strict';
import test from 'node:test';
import { AVATARS, CHECK_IN, HIDING_REPORTS, MOST_PICTURES, OFFICIAL, PICTURES, slugOf, WALKOVER } from '../../src/social.ts';
import { Refused } from '../../src/worker/requests.ts';
import { decide } from '../../src/worker/social/bracket.ts';
import { award, cancel, claim, createCup, cup, cups, enter, expel, retire } from '../../src/worker/social/cups.ts';
import { answered, befriend, block, invite } from '../../src/worker/social/friends.ts';
import { complain } from '../../src/worker/social/complaints.ts';
import { me } from '../../src/worker/social/me.ts';
import { notices } from '../../src/worker/social/notices.ts';
import { attach, pictureNamed } from '../../src/worker/social/pictures.ts';
import { player, ranking } from '../../src/worker/social/players.ts';
import { deleteAccount, mute, rename, saveProfile } from '../../src/worker/social/profiles.ts';
import { absolve, like, post, remove, report, wall } from '../../src/worker/social/wall.ts';
import { NOON, people, type World, world } from './support.ts';

const HOUR = 60 * 60 * 1000;
const CODE = 'abcdefghijklmnopqrstuv';

async function during(names: readonly string[], play: (here: World) => Promise<void>): Promise<void> {
  const here = await world();
  try {
    await people(here, names);
    await play(here);
  } finally {
    await here.close();
  }
}

function says(message: string): (error: unknown) => boolean {
  return error => error instanceof Error && error.message === message;
}

test('a profile needs a sign-in, a free and decent name, and can change', async () => {
  await during(['Anna'], async here => {
    const { ask, db } = here;
    await db.prepare("INSERT INTO accounts (id) VALUES ('google-Bea')").run();
    const save = (account: string | null, name: string) => saveProfile(ask(account, NOON, { name, avatar: AVATARS[1] }));
    await assert.rejects(save(null, 'Bea'), Refused);
    await assert.rejects(save('nobody', 'Bea'), Refused);
    await assert.rejects(save('google-Bea', 'ànna'), says('questo nome è già preso'));
    await assert.rejects(save('google-Bea', 'Admin'), says('serve un altro nome'));
    await assert.rejects(save('google-Bea', 'Анна'), says('nel nome usa solo lettere e numeri'));
    await save('google-Bea', 'Valerio');
    await assert.rejects(save('google-Anna', 'VaIer1o'), says('questo nome è già preso'));
    await save('google-Bea', 'Bea Rossi');
    await save('google-Anna', 'Anna B');
    assert.equal((await player(ask(null, NOON, { slug: 'bea-rossi' }))).name, 'Bea Rossi');
    await assert.rejects(player(ask(null, NOON, { slug: 'anna' })), Refused);
  });
});

test('a friendship starts when both want it, and only friends are seen online and invited', async () => {
  await during(['Anna', 'Bea'], async ({ ask }) => {
    const anna = (body: Readonly<Record<string, unknown>>) => ask('google-Anna', NOON, body);
    const bea = (body: Readonly<Record<string, unknown>>) => ask('google-Bea', NOON, body);
    await befriend(anna({ slug: 'bea', wanted: true }));
    assert.deepEqual((await me(anna({}))).asked.map(({ name }) => name), ['Bea']);
    assert.deepEqual((await me(bea({}))).asking.map(({ name }) => name), ['Anna']);
    await assert.rejects(invite(anna({ slug: 'bea', game: 'scopa', code: CODE })), says('puoi invitare solo i tuoi amici'));
    await befriend(bea({ slug: 'anna', wanted: true }));
    await invite(anna({ slug: 'bea', game: 'scopa', code: CODE }));
    const seen = await me(bea({}));
    assert.deepEqual(seen.friends.map(({ name, presence }) => [name, presence]), [['Anna', 'online']]);
    assert.deepEqual(seen.invites.map(({ host, code }) => [host.name, code]), [['Anna', CODE]]);
    assert.equal((await me(ask('google-Bea', NOON + HOUR, {}))).friends[0]?.presence, 'away');
    await block(bea({ slug: 'anna', wanted: true }));
    const after = await me(bea({}));
    assert.deepEqual([after.friends, after.invites, after.blocked.map(({ name }) => name)], [[], [], ['Anna']]);
    await assert.rejects(befriend(anna({ slug: 'bea', wanted: true })), says('questo giocatore non si può aggiungere'));
  });
});

test('the wall is read by everyone, without what was blocked or reported', async () => {
  await during(['Anna', 'Bea', 'Ciro', 'Dina', 'Elio'], async ({ ask, db }) => {
    const as = (name: string, body: Readonly<Record<string, unknown>>) => ask(`google-${name}`, NOON, body);
    const said = (text: string, parent: number | null) => ({ text, parent, game: null, cup: null, code: null });
    await assert.rejects(post(ask(null, NOON, said('ciao', null))), Refused);
    await assert.rejects(post(as('Anna', said('guarda www.altro.it', null))), says('in bacheca niente link'));
    for (const link of ['vieni su t.me/gruppo', 'pippo.com', 'https://a']) await assert.rejects(post(as('Anna', said(link, null))), says('in bacheca niente link'));
    for (const empty of ['   ', '\u200B']) await assert.rejects(post(as('Anna', said(empty, null))), says('scrivi qualcosa'));
    await assert.rejects(post(as('Anna', said('porco dio', null))), says('in bacheca niente parolacce'));
    await post(as('Anna', said('chi gioca\n stasera?', null)));
    await post(as('Bea', said('io', 1)));
    await assert.rejects(post(as('Ciro', said('anch’io', 2))), says('si risponde solo al primo messaggio'));
    assert.equal((await me(ask('google-Anna', NOON, {}))).unread, 1);
    await like(as('Bea', { post: 1, wanted: true }));
    await like(as('Bea', { post: 1, wanted: false }));
    await like(as('Bea', { post: 1, wanted: true }));
    assert.deepEqual((await notices(as('Anna', {}))).map(({ kind, who, thread, fresh }) => [kind, who?.name, thread, fresh]), [['liked', 'Bea', 1, true], ['replied', 'Bea', 1, true]]);
    assert.equal((await me(as('Anna', {}))).unread, 0);
    const [thread] = (await wall(ask(null, NOON, {}))).threads;
    assert.deepEqual([thread?.text, thread?.likes, thread?.liked, thread?.replies.map(({ text }) => text)], ['chi gioca stasera?', 1, false, ['io']]);
    await block(as('Ciro', { slug: 'bea', wanted: true }));
    assert.deepEqual((await wall(as('Ciro', {}))).threads[0]?.replies, []);
    const reporting = async (now: number) => { for (const name of ['Bea', 'Ciro', 'Dina'].slice(0, HIDING_REPORTS)) await report(ask(`google-${name}`, now, { post: 1 })); };
    await reporting(NOON);
    assert.equal((await wall(ask(null, NOON, {}))).threads.length, 1);
    await db.prepare('DELETE FROM reports').run();
    await reporting(NOON + 24 * HOUR);
    assert.deepEqual((await wall(ask(null, NOON, {}))).threads, []);
    await assert.rejects(absolve(as('Elio', { post: 1 })), Refused);
    await db.prepare("UPDATE profiles SET role = 'moderator' WHERE slug = 'elio'").run();
    assert.equal((await wall(as('Elio', {}))).threads[0]?.reports, 3);
    await absolve(as('Elio', { post: 1 }));
    await remove(as('Bea', { post: 1 }));
    assert.equal((await wall(ask(null, NOON, {}))).threads.length, 1);
    await remove(as('Anna', { post: 1 }));
    assert.equal((await wall(ask(null, NOON, {}))).threads.length, 0);
  });
});

test('older posts come in pages', async () => {
  await during(['Anna'], async ({ ask, db }) => {
    await db.batch(Array.from({ length: 25 }, (_, index) => db.prepare("INSERT INTO posts (account, at, text, cleared) VALUES ('google-Anna', ?, ?, 0)").bind(NOON, `n ${String(index)}`)));
    const first = await wall(ask(null, NOON, {}));
    const second = await wall(ask(null, NOON, { before: String(first.older) }));
    assert.deepEqual([first.threads.length, second.threads.length, second.older], [20, 5, null]);
  });
});

test('the ranking counts only who has a profile', async () => {
  await during(['Anna', 'Bea'], async ({ ask, db }) => {
    await db.batch([
      db.prepare("INSERT INTO accounts (id) VALUES ('hidden')"),
      ...[['hidden', 1700], ['google-Anna', 1516], ['google-Bea', 1484]].map(([account, rating]) => db.prepare("INSERT INTO ratings (account, game, rating, played) VALUES (?, 'scopa', ?, 1)").bind(account, rating)),
      db.prepare("UPDATE accounts SET scopa_played = 1 WHERE id = 'google-Bea'"),
    ]);
    const rows = await ranking(ask('google-Bea', NOON, { game: 'scopa' }));
    assert.deepEqual(rows.map(({ place, name, yours }) => [place, name, yours]), [[1, 'Anna', false], [2, 'Bea', true]]);
    assert.deepEqual((await player(ask(null, NOON, { slug: 'bea' }))).standings, [{ game: 'scopa', played: 1, won: 0, rating: 1484, place: 2 }]);
  });
});

test('a tournament pairs who is there, takes the results from the tables and crowns a winner', async () => {
  await during(['Anna', 'Bea', 'Ciro', 'Dina'], async here => {
    const { ask, db, gathered } = here;
    const starts = NOON + HOUR;
    await assert.rejects(createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts: NOON, playing: true })), says('scegli un’ora più avanti'));
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa di Natale', game: 'scopa', starts, playing: true }));
    for (const name of ['Bea', 'Ciro', 'Dina']) await enter(ask(`google-${name}`, NOON, { cup: id, wanted: true }));
    for (const name of ['Anna', 'Bea', 'Ciro']) await me(ask(`google-${name}`, starts, {}));
    assert.equal((await cup(ask(null, starts, { id, cup: id }))).state, 'open');
    const late = starts + CHECK_IN;
    const begun = await cup(ask('google-Dina', late, { cup: id }));
    assert.deepEqual([begun.state, begun.ties.length, begun.ties.filter(({ done }) => done).length, gathered.length], ['playing', 2, 1, 1]);
    await assert.rejects(enter(ask('google-Dina', late, { cup: id, wanted: true })), says('le iscrizioni sono chiuse'));
    const [one, other] = gathered[0] ?? [];
    assert.equal((await me(ask(`google-${one ?? ''}`, late, {}))).matches[0]?.against, other);
    assert.equal(await decide({ env: ask(null, late, {}).env, db, now: late }, id, `google-${one ?? ''}`, `google-${other ?? ''}`), true);
    assert.equal(await decide({ env: ask(null, late, {}).env, db, now: late }, id, `google-${other ?? ''}`, `google-${one ?? ''}`), false);
    const final = gathered[1] ?? [];
    assert.equal(final.length, 2);
    const [winner = '', loser = ''] = final;
    await assert.rejects(claim(ask(`google-${winner}`, late, { cup: id })), says('aspetta ancora qualche minuto'));
    const waited = late + WALKOVER;
    const claiming = () => claim(ask(`google-${winner}`, waited, { cup: id }));
    here.await(null, late);
    await assert.rejects(claiming(), says('al tavolo si aspettano tutti e due'));
    here.await(winner, late);
    await assert.rejects(claiming(), says('al tavolo tocca a te'));
    here.await(loser, waited - 1000);
    await assert.rejects(claiming(), says('ha giocato da poco: aspetta ancora qualche minuto'));
    here.await(loser, late);
    await claiming();
    const ended = await cup(ask(null, late + WALKOVER, { cup: id }));
    assert.deepEqual([ended.state, ended.champion], ['over', winner]);
    await db.prepare("UPDATE profiles SET role = 'moderator' WHERE slug = 'dina'").run();
    await assert.rejects(award(ask('google-Dina', late, { cup: id, winner: loser.toLowerCase(), loser: winner.toLowerCase() })), says('questa partita è già decisa'));
    const told = async (name: string) => (await notices(ask(`google-${name}`, late, {}))).map(({ kind }) => kind);
    assert.deepEqual([(await told(winner)).slice(0, 2), await told('Dina')], [['over', 'turn'], ['over', 'missed', 'soon']]);
    assert.deepEqual((await told(loser)).slice(0, 2), ['absent', 'over']);
    assert.equal((await player(ask(null, late, { slug: winner.toLowerCase() }))).cups, 0);
  });
});

test('a tournament whose players vanish comes to an end by itself', async () => {
  await during(['Anna', 'Bea', 'Ciro'], async ({ ask, db }) => {
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts, playing: true }));
    for (const name of ['Bea', 'Ciro']) await enter(ask(`google-${name}`, NOON, { cup: id, wanted: true }));
    await db.prepare('UPDATE profiles SET seen = ?').bind(starts).run();
    const begun = await cup(ask(null, starts + CHECK_IN, { cup: id }));
    const waiting = begun.ties.find(({ done }) => done)?.winner;
    assert.equal((await cup(ask(null, starts + 2 * HOUR, { cup: id }))).state, 'playing');
    const ended = await cup(ask(null, starts + 3 * HOUR, { cup: id }));
    assert.deepEqual([ended.state, ended.champion], ['over', waiting]);
  });
});

test('a tournament nobody comes to is called off', async () => {
  await during(['Anna', 'Bea'], async ({ ask }) => {
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa vuota', game: 'briscola', starts: NOON + HOUR, playing: true }));
    await enter(ask('google-Bea', NOON, { cup: id, wanted: true }));
    assert.deepEqual((await cups(ask(null, NOON, {}))).map(({ entrants }) => entrants), [2]);
    assert.equal((await cup(ask(null, NOON + HOUR + CHECK_IN, { cup: id }))).state, 'void');
    assert.deepEqual(await cups(ask(null, NOON + HOUR + CHECK_IN, {})), []);
  });
});

test('deleting the account takes everything away and lets the opponent through', async () => {
  await during(['Anna', 'Bea'], async ({ ask, db }) => {
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts, playing: true }));
    await enter(ask('google-Bea', NOON, { cup: id, wanted: true }));
    await post(ask('google-Anna', NOON, { text: 'ciao', parent: null, game: null, cup: id, code: null }));
    for (const name of ['Anna', 'Bea']) await me(ask(`google-${name}`, starts, {}));
    assert.equal((await cup(ask(null, starts + CHECK_IN, { cup: id }))).state, 'playing');
    await deleteAccount(ask('google-Anna', starts + CHECK_IN, {}));
    const left = await cup(ask(null, starts + CHECK_IN, { cup: id }));
    assert.deepEqual([left.state, left.champion, left.host], ['over', 'Bea', null]);
    assert.equal(await db.prepare('SELECT COUNT(*) AS posts FROM posts').first('posts'), 0);
    await assert.rejects(me(ask(null, NOON, {})), Refused);
  });
});

test('who retires lets the opponent through, and an organiser may stay out', async () => {
  await during(['Anna', 'Bea', 'Ciro'], async ({ ask }) => {
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa 25/12', game: 'scopa', starts, playing: false }));
    for (const name of ['Bea', 'Ciro']) await enter(ask(`google-${name}`, NOON, { cup: id, wanted: true }));
    for (const name of ['Anna', 'Bea', 'Ciro']) await me(ask(`google-${name}`, starts, {}));
    const late = starts + CHECK_IN;
    assert.equal((await cup(ask(null, late, { cup: id }))).ties.length, 1);
    await assert.rejects(retire(ask('google-Anna', late, { cup: id })), says('non hai partite da giocare'));
    await retire(ask('google-Bea', late, { cup: id }));
    assert.equal((await cup(ask(null, late, { cup: id }))).champion, 'Ciro');
  });
});

test('friendships and invites leave a notice for whoever they concern', async () => {
  await during(['Anna', 'Bea'], async ({ ask }) => {
    const as = (name: string, body: Readonly<Record<string, unknown>>) => ask(`google-${name}`, NOON, body);
    const told = async (name: string) => (await notices(as(name, {}))).map(({ kind }) => kind);
    await befriend(as('Anna', { slug: 'bea', wanted: true }));
    assert.deepEqual(await told('Bea'), ['asked']);
    await befriend(as('Bea', { slug: 'anna', wanted: true }));
    await befriend(as('Bea', { slug: 'anna', wanted: true }));
    assert.deepEqual([(await me(as('Bea', {}))).asked, (await me(as('Anna', {}))).asking], [[], []]);
    await invite(as('Anna', { slug: 'bea', game: 'scopa', code: CODE }));
    assert.equal((await told('Bea'))[0], 'invited');
    await answered(as('Bea', { slug: 'anna', coming: false }));
    assert.deepEqual(await told('Anna'), ['declined', 'accepted']);
    await befriend(as('Bea', { slug: 'anna', wanted: false }));
    assert.deepEqual(await told('Anna'), []);
    await block(as('Bea', { slug: 'anna', wanted: true }));
    assert.deepEqual([await told('Anna'), await told('Bea')], [[], []]);
  });
});

test('a moderator can take a name away, and a deleted account leaves no report behind', async () => {
  await during(['Anna', 'Bea', 'Ciro'], async ({ ask, db }) => {
    await complain(ask('google-Bea', NOON, { kind: 'player', slug: 'anna' }));
    await assert.rejects(rename(ask('google-Bea', NOON, { slug: 'anna' })), Refused);
    await db.prepare("UPDATE profiles SET role = 'moderator' WHERE slug = 'ciro'").run();
    const slug = await rename(ask('google-Ciro', NOON, { slug: 'anna' }));
    assert.match((await player(ask(null, NOON, { slug }))).name, /^Giocatore \d{4}$/u);
    await deleteAccount(ask('google-Anna', NOON, {}));
    assert.equal(await db.prepare('SELECT COUNT(*) AS left FROM complaints').first('left'), 0);
  });
});

test('many requests at once start one bracket, and call each player once', async () => {
  await during(['Anna', 'Bea', 'Ciro', 'Dina'], async ({ ask }) => {
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts, playing: true }));
    for (const name of ['Bea', 'Ciro', 'Dina']) await enter(ask(`google-${name}`, NOON, { cup: id, wanted: true }));
    for (const name of ['Anna', 'Bea', 'Ciro', 'Dina']) await me(ask(`google-${name}`, starts, {}));
    const late = starts + CHECK_IN;
    const [begun] = await Promise.all(Array.from({ length: 6 }, () => cup(ask(null, late, { cup: id }))));
    const ties = (await cup(ask(null, late, { cup: id }))).ties;
    assert.deepEqual([begun?.id, ties.length], [id, 2]);
    for (const { one, other } of ties) for (const [name, against] of [[one, other], [other, one]]) {
      const called = (await notices(ask(`google-${name ?? ''}`, late, {}))).filter(({ kind }) => kind === 'turn');
      assert.deepEqual(called.map(({ who }) => who?.name), [against]);
    }
  });
});

test('who does not play for ten minutes lets the opponent through, and the table is told', async () => {
  await during(['Anna', 'Bea'], async here => {
    const { ask, gathered, concluded } = here;
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts, playing: true }));
    await enter(ask('google-Bea', NOON, { cup: id, wanted: true }));
    for (const name of ['Anna', 'Bea']) await me(ask(`google-${name}`, starts, {}));
    const late = starts + CHECK_IN;
    await cup(ask(null, late, { cup: id }));
    const [still = '', waiting] = gathered[0] ?? [];
    here.await(still, late + WALKOVER);
    assert.equal((await cup(ask(null, late + WALKOVER, { cup: id }))).state, 'playing');
    const ended = await cup(ask(null, late + 2 * WALKOVER, { cup: id }));
    assert.deepEqual([ended.champion, concluded.length], [waiting, 1]);
  });
});

test('who was silenced stays silent after deleting the account, and a name taken away does not come back', async () => {
  await during(['Anna', 'Bea', 'Ciro'], async ({ ask, db }) => {
    const as = (name: string, body: Readonly<Record<string, unknown>>) => ask(`google-${name}`, NOON, body);
    await db.prepare("UPDATE profiles SET role = 'moderator' WHERE slug = 'ciro'").run();
    await assert.rejects(mute(as('Bea', { slug: 'anna', wanted: true })), Refused);
    await mute(as('Ciro', { slug: 'anna', wanted: true }));
    await deleteAccount(as('Anna', {}));
    await db.prepare("INSERT INTO accounts (id) VALUES ('google-Anna')").run();
    await assert.rejects(saveProfile(as('Anna', { name: 'Anna', avatar: AVATARS[0] })), says('serve un altro nome'));
    await saveProfile(as('Anna', { name: 'Annina', avatar: AVATARS[0] }));
    await assert.rejects(saveProfile(as('Anna', { name: 'Gina', avatar: AVATARS[0] })), says('non puoi cambiare nome'));
    const role = () => db.prepare("SELECT role FROM profiles WHERE account = 'google-Anna'").first('role');
    assert.equal(await role(), 'muted');
    await mute(as('Ciro', { slug: 'annina', wanted: false }));
    assert.equal(await role(), 'player');
    await rename(as('Ciro', { slug: 'bea' }));
    assert.deepEqual((await notices(as('Bea', {}))).map(({ kind }) => kind), ['renamed']);
    for (const name of ['Bea', 'Admin 1', 'Staff-1', 'Moderatori', 'Assistenza', 'Adm1n', 'M0derat0re', 'B0t', '5taff']) await assert.rejects(saveProfile(as('Bea', { name, avatar: AVATARS[0] })), says('serve un altro nome'));
  });
});

test('a tournament called off while the next table is laid stops there', async () => {
  await during(['Anna', 'Bea', 'Ciro'], async here => {
    const { ask, db, gathered } = here;
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts, playing: false }));
    await db.prepare("INSERT INTO entrants (cup, account, at) SELECT ?, account, 0 FROM profiles").bind(id).run();
    await db.prepare('UPDATE profiles SET seen = ?').bind(starts).run();
    const late = starts + CHECK_IN;
    await cup(ask(null, late, { cup: id }));
    const [one = '', other = ''] = gathered[0] ?? [];
    const { env } = ask(null, late, {});
    const tables = env.SCOPA_TABLES;
    const stopping = { getByName: (code: string) => ({ gather: async (...given: readonly unknown[]) => {
      await db.prepare("UPDATE cups SET state = 'void' WHERE id = ?").bind(id).run();
      return (tables.getByName(code).gather as (...all: readonly unknown[]) => Promise<string[]>)(...given);
    } }) };
    await decide({ env: { ...env, SCOPA_TABLES: stopping as unknown as typeof env.SCOPA_TABLES }, db, now: late }, id, `google-${one}`, `google-${other}`);
    assert.equal(gathered.length, 2);
    await assert.rejects(cancel(ask('google-Bea', late, { cup: id })), Refused);
  });
});

test('a day allows only so many posts, reports and requests, also when they are deleted', async () => {
  await during(['Anna', 'Bea'], async ({ ask }) => {
    const as = (name: string, body: Readonly<Record<string, unknown>>) => ask(`google-${name}`, NOON, body);
    const said = { text: 'ciao', parent: null, game: null, cup: null, code: null };
    for (let id = 1; id <= 30; id++) {
      await post(as('Anna', said));
      await remove(as('Anna', { post: id }));
    }
    await assert.rejects(post(as('Anna', said)), says('per oggi hai scritto abbastanza'));
    for (let turn = 0; turn < 2; turn++) {
      await befriend(as('Anna', { slug: 'bea', wanted: true }));
      await befriend(as('Bea', { slug: 'anna', wanted: false }));
    }
    await assert.rejects(befriend(as('Anna', { slug: 'bea', wanted: true })), says('per oggi basta richieste a questo giocatore'));
  });
});

test('who organises can turn someone away, and does not judge a tournament they play in', async () => {
  await during(['Anna', 'Bea', 'Ciro', 'Dina', 'Elio'], async ({ ask, db }) => {
    const starts = NOON + HOUR;
    const id = await createCup(ask('google-Anna', NOON, { title: 'Coppa', game: 'scopa', starts, playing: true }));
    for (const name of ['Bea', 'Ciro', 'Dina', 'Elio']) await enter(ask(`google-${name}`, NOON, { cup: id, wanted: true }));
    await assert.rejects(expel(ask('google-Bea', NOON, { cup: id, slug: 'elio' })), Refused);
    await block(ask('google-Anna', NOON, { slug: 'elio', wanted: true }));
    await expel(ask('google-Anna', NOON, { cup: id, slug: 'elio' }));
    await assert.rejects(enter(ask('google-Elio', NOON, { cup: id, wanted: true })), says('chi organizza non ti ha ammesso'));
    await db.prepare('UPDATE profiles SET seen = ?').bind(starts).run();
    const { ties } = await cup(ask(null, starts + CHECK_IN, { cup: id }));
    const [away] = ties.filter(({ one, other }) => one !== 'Anna' && other !== 'Anna');
    await assert.rejects(award(ask('google-Anna', starts + CHECK_IN, { cup: id, winner: away?.one?.toLowerCase(), loser: away?.other?.toLowerCase() })), says('il torneo è iniziato e ci giochi anche tu'));
  });
});

test('only the account of the site puts pictures on the wall, and they go away with the post', async () => {
  await during(['Anna', 'Sito'], async here => {
    const { ask, db } = here;
    const picture = Uint8Array.from([0xff, 0xd8, 0xff, 1, 2, 3]);
    const site = (body: Readonly<Record<string, unknown>>) => ask('google-Sito', NOON, body);
    const plain = { text: 'ciao', parent: null, game: null, cup: null, code: null };
    await db.prepare('UPDATE profiles SET name = ?1, slug = ?2, look = ?2 WHERE account = ?3').bind(OFFICIAL, slugOf(OFFICIAL), 'google-Sito').run();
    await assert.rejects(saveProfile(ask('google-Anna', NOON, { name: OFFICIAL, avatar: AVATARS[0] })));
    await assert.rejects(saveProfile(ask('google-Anna', NOON, { name: 'Facciamouna', avatar: AVATARS[0] })), says('serve un altro nome'));
    await post(ask('google-Anna', NOON, plain));
    await assert.rejects(attach(ask('google-Anna', NOON, {}), picture), says('le immagini le mette solo il sito'));
    await assert.rejects(post(ask('google-Anna', NOON, { ...plain, text: OFFICIAL })), says('in bacheca niente link'));
    await post(site({ ...plain, text: `benvenuti su ${OFFICIAL}` }));
    await assert.rejects(attach(site({}), Uint8Array.from([1, 2, 3])), says('questa immagine non si legge'));
    for (let sent = 0; sent < MOST_PICTURES; sent += 1) await attach(site({}), picture);
    await assert.rejects(attach(site({}), picture), says(`al massimo ${String(MOST_PICTURES)} immagini`));
    const { threads: [mine, hers] } = await wall(ask(null, NOON, {}));
    assert.deepEqual([mine?.author.name, mine?.pictures.length, hers?.pictures], [OFFICIAL, MOST_PICTURES, []]);
    const asked = (id: string) => pictureNamed(new Request(`https://example.test${PICTURES}${id}`), site({}).env);
    const found = await asked(String(mine?.pictures[0]));
    assert.equal(found.headers.get('Content-Type'), 'image/jpeg');
    assert.deepEqual(new Uint8Array(await found.arrayBuffer()), picture);
    assert.equal((await asked('x')).status, 404);
    await remove(site({ post: mine?.id }));
    assert.equal(await db.prepare('SELECT COUNT(*) AS kept FROM pictures').first<number>('kept'), 0);
  });
});
