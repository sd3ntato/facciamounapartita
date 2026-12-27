import { text } from '../../fields.ts';
import { refuse } from '../../game/errors.ts';
import { SECRET, sealed } from '../../password.ts';
import type { Grant } from '../../protocol.ts';
import { AVATARS, OFFICIAL, slugOf } from '../../social.ts';
import { Refused } from '../requests.ts';
import { name as nameIn } from '../seating.ts';
import { closeSessions, issue, sessionKey } from '../sessions.ts';
import { type Ask, signed } from './asking.ts';
import { guarded, insistPassword, keyed, rationed } from './locks.ts';
import { freeName, lookOf } from './profiles.ts';

const NEWCOMERS_A_DAY = 10;
const WRONG = 'username o password sbagliati';

interface Lock {
  readonly account: string;
  readonly name: string;
  readonly salt: string;
  readonly seal: string;
  readonly version: number;
}

async function lockOf(db: D1Database, slug: string): Promise<Lock | null> {
  return db.prepare('SELECT p.account, p.name, s.salt, s.seal, a.version FROM profiles p JOIN passwords s ON s.account = p.account JOIN accounts a ON a.id = p.account WHERE p.slug = ?').bind(slug).first<Lock>();
}

function called(value: unknown): string {
  return slugOf(value === OFFICIAL ? value : nameIn(value));
}

export async function salt({ env, db, body }: Ask): Promise<string> {
  const slug = called(body.name);
  return (await lockOf(db, slug))?.salt ?? keyed(env.SESSION_SECRET, `salt ${slug}`);
}

export async function register(ask: Ask): Promise<Grant> {
  const { env, db, now, caller, body } = ask;
  const { name, slug } = await freeName(db, body.name, null);
  const [grain, proof, recovery] = [text(body.salt, SECRET), text(body.proof, SECRET), text(body.recovery, SECRET)];
  await rationed(ask, `account ${caller}`, NEWCOMERS_A_DAY, 'da questa connessione oggi sono già nati tanti account, riprova domani');
  const account = `password-${crypto.randomUUID()}`;
  await db.batch([
    db.prepare('INSERT INTO accounts (id) VALUES (?)').bind(account),
    db.prepare('INSERT INTO passwords (account, salt, seal, recovery) VALUES (?, ?, ?, ?)').bind(account, grain, await sealed(proof), await sealed(recovery)),
    db.prepare("INSERT INTO profiles (account, slug, look, name, avatar, role, at, seen, busy) VALUES (?, ?, ?, ?, ?, 'player', ?, ?, 0)").bind(account, slug, lookOf(slug), name, AVATARS[0], now, now),
  ]);
  return issue({ account, name }, 0, sessionKey(env.SESSION_SECRET));
}

export async function enterWith(ask: Ask): Promise<Grant> {
  const { env, db, body } = ask;
  const slug = called(body.name);
  const given = await sealed(text(body.proof, SECRET));
  await guarded(ask, slug);
  const lock = await lockOf(db, slug);
  if (lock?.seal !== given) throw new Refused(400, WRONG);
  return issue(lock, lock.version, sessionKey(env.SESSION_SECRET));
}

async function closedElsewhere({ version }: { readonly version: number }, { env, account, db }: Ask): Promise<Grant> {
  if (account === null) throw new Error('nobody asked for a new session');
  const name = await db.prepare('SELECT name FROM profiles WHERE account = ?').bind(account).first<string>('name');
  return issue({ account, name }, version, sessionKey(env.SESSION_SECRET));
}

export async function changePassword(ask: Ask): Promise<Grant> {
  const { db, body } = ask;
  const account = signed(ask);
  const [grain, renewed] = [text(body.salt, SECRET), text(body.renewed, SECRET)];
  await insistPassword(ask, account);
  const [changed, closed] = await db.batch<{ readonly version: number }>([
    db.prepare('UPDATE passwords SET salt = ?, seal = ? WHERE account = ?').bind(grain, await sealed(renewed), account),
    closeSessions(db, account),
  ]);
  refuse(changed?.meta.changes !== 1, 'questo account non ha una password');
  const version = closed?.results[0];
  if (version === undefined) throw new Error('an account without a version');
  return closedElsewhere(version, ask);
}

export async function leaveAll(ask: Ask): Promise<null> {
  await closeSessions(ask.db, signed(ask)).run();
  return null;
}

export async function renewRecovery(ask: Ask): Promise<null> {
  const account = signed(ask);
  const recovery = await sealed(text(ask.body.recovery, SECRET));
  await insistPassword(ask, account);
  const { meta } = await ask.db.prepare('UPDATE passwords SET recovery = ? WHERE account = ?').bind(recovery, account).run();
  refuse(meta.changes === 0, 'questo account non ha una password');
  return null;
}
