import { oneOf } from '../../fields.ts';
import { decent } from '../../game/decency.ts';
import { refuse } from '../../game/errors.ts';
import { ACCESS_NEEDED, AVATARS, type Person, slugOf, validSlug } from '../../social.ts';
import { Refused } from '../requests.ts';
import { name as nameIn } from '../seating.ts';
import { EXPIRED } from '../sessions.ts';
import { type Ask, memberCalled, moderator, signed } from './asking.ts';
import { cupIn, withdraw } from './cups.ts';

const RESERVED = ['admin', 'amministratore', 'amministrazione', 'moderatore', 'moderatrice', 'staff', 'bot', 'ospite', 'facciamounapartita', 'facciamo-partita'];

interface Named {
  readonly name: string;
  readonly slug: string;
}

export async function freeName(db: D1Database, given: unknown, account: string | null): Promise<Named> {
  const name = nameIn(given);
  const slug = slugOf(name);
  refuse(!validSlug(slug), 'nel nome usa solo lettere e numeri');
  refuse(!decent(name) || RESERVED.includes(slug), 'serve un altro nome');
  const holder = await db.prepare('SELECT account FROM profiles WHERE slug = ?').bind(slug).first<string>('account');
  refuse(holder !== null && holder !== account, 'questo nome è già preso');
  return { name, slug };
}

export async function saveProfile(ask: Ask): Promise<Person> {
  const { db, now, body } = ask;
  const account = signed(ask);
  const avatar = oneOf(body.avatar, AVATARS);
  const { name, slug } = await freeName(db, body.name, account);
  const { meta } = await db.prepare(`INSERT INTO profiles (account, slug, name, avatar, role, at, seen, busy) SELECT id, ?1, ?2, ?3, 'player', ?4, ?4, 0 FROM accounts WHERE id = ?5
    ON CONFLICT (account) DO UPDATE SET slug = excluded.slug, name = excluded.name, avatar = excluded.avatar`).bind(slug, name, avatar, now, account).run();
  if (meta.changes === 0) throw new Refused(ACCESS_NEEDED, EXPIRED);
  return { name, avatar };
}

export async function deleteAccount(ask: Ask): Promise<null> {
  const account = signed(ask);
  await withdraw(ask, account);
  await ask.db.prepare('DELETE FROM accounts WHERE id = ?').bind(account).run();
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
  const { account } = await memberCalled(db, body.slug);
  const name = `Giocatore ${String(1000 + crypto.getRandomValues(new Uint32Array(1)).reduce((_, value) => value % 9000, 0))}`;
  await db.prepare('UPDATE profiles SET name = ?, slug = ? WHERE account = ?').bind(name, slugOf(name), account).run();
  return slugOf(name);
}
