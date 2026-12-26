import { flag, oneOf } from '../../fields.ts';
import { decent, lettered } from '../../game/decency.ts';
import { refuse } from '../../game/errors.ts';
import { sealed } from '../../password.ts';
import { ACCESS_NEEDED, AVATARS, type Person, slugOf, validSlug } from '../../social.ts';
import { Refused } from '../requests.ts';
import { name as nameIn } from '../seating.ts';
import { EXPIRED } from '../sessions.ts';
import { type Ask, memberCalled, memberOf, moderator, signed } from './asking.ts';
import { cupIn, withdraw } from './cups.ts';
import { insistPassword } from './locks.ts';
import { notice } from './notices.ts';

const RESERVED = ['admin', 'amministrat', 'moderator', 'moderatric', 'staff', 'assisten', 'gestor', 'supporto', 'facciamounapartita', 'facciamopartita'];
const TAKEN = ['bot', 'ospite'];

function official(slug: string): boolean {
  const joined = slug.replaceAll('-', '');
  return [joined.replace(/\d/gu, ''), lettered(joined)].some(bare => TAKEN.includes(bare) || RESERVED.some(part => bare.includes(part)));
}

export function lookOf(slug: string): string {
  return slug.replace(/[i1]/gu, 'l').replaceAll('0', 'o');
}

interface Named {
  readonly name: string;
  readonly slug: string;
}

export async function freeName(db: D1Database, given: unknown, account: string | null): Promise<Named> {
  const name = nameIn(given);
  const slug = slugOf(name);
  refuse(!validSlug(slug), 'nel nome usa solo lettere e numeri');
  refuse(!decent(name) || official(slug), 'serve un altro nome');
  refuse(await db.prepare('SELECT 1 FROM barred WHERE look = ?').bind(lookOf(slug)).first() !== null, 'serve un altro nome');
  const holder = await db.prepare('SELECT account FROM profiles WHERE look = ?').bind(lookOf(slug)).first<string>('account');
  refuse(holder !== null && holder !== account, 'questo nome è già preso');
  return { name, slug };
}

export async function saveProfile(ask: Ask): Promise<Person> {
  const { db, now, body } = ask;
  const account = signed(ask);
  const avatar = oneOf(body.avatar, AVATARS);
  const { name, slug } = await freeName(db, body.name, account);
  const own = await memberOf(ask);
  refuse(own?.role === 'muted' && slugOf(own.name) !== slug, 'non puoi cambiare nome');
  const { meta } = await db.prepare(`INSERT INTO profiles (account, look, slug, name, avatar, role, at, seen, busy) SELECT id, ?7, ?1, ?2, ?3, CASE WHEN EXISTS (SELECT 1 FROM silenced WHERE mark = ?6) THEN 'muted' ELSE 'player' END, ?4, ?4, 0 FROM accounts WHERE id = ?5
    ON CONFLICT (account) DO UPDATE SET slug = excluded.slug, look = excluded.look, name = excluded.name, avatar = excluded.avatar`).bind(slug, name, avatar, now, account, await sealed(account), lookOf(slug)).run();
  if (meta.changes === 0) throw new Refused(ACCESS_NEEDED, EXPIRED);
  return { name, avatar };
}

export async function deleteAccount(ask: Ask): Promise<null> {
  const account = signed(ask);
  await insistPassword(ask, account);
  await withdraw(ask, account);
  const { db } = ask;
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO silenced (mark) SELECT ? FROM profiles WHERE account = ? AND role = 'muted'").bind(await sealed(account), account),
    db.prepare("INSERT OR IGNORE INTO barred (look) SELECT look FROM profiles WHERE account = ? AND role = 'muted'").bind(account),
    db.prepare('DELETE FROM accounts WHERE id = ?').bind(account),
  ]);
  return null;
}

export async function rename(ask: Ask): Promise<string> {
  const { db, body } = ask;
  await moderator(ask);
  if (body.cup !== undefined) {
    const { id } = await cupIn(ask);
    await db.prepare("UPDATE cups SET title = 'Torneo' WHERE id = ?").bind(id).run();
    return id;
  }
  const { account, name: taken } = await memberCalled(db, body.slug);
  const name = `Giocatore ${String(1000 + crypto.getRandomValues(new Uint32Array(1)).reduce((_, value) => value % 9000, 0))}`;
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO barred (look) VALUES (?)').bind(lookOf(slugOf(taken))),
    db.prepare('UPDATE profiles SET name = ?, slug = ?, look = ? WHERE account = ?').bind(name, slugOf(name), lookOf(slugOf(name)), account),
    notice(db, ask.now, { account, kind: 'renamed', who: null, post: null, cup: null, game: null }),
  ]);
  return slugOf(name);
}

export async function mute(ask: Ask): Promise<null> {
  const { db, body } = ask;
  await moderator(ask);
  const { account } = await memberCalled(db, body.slug);
  const [from, to] = flag(body.wanted) ? ['player', 'muted'] : ['muted', 'player'];
  const { meta } = await db.prepare('UPDATE profiles SET role = ? WHERE account = ? AND role = ?').bind(to, account, from).run();
  refuse(meta.changes === 0, 'non si può');
  if (to === 'player') await db.prepare('DELETE FROM silenced WHERE mark = ?').bind(await sealed(account)).run();
  return null;
}
