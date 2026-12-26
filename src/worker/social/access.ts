import { text } from '../../fields.ts';
import { refuse } from '../../game/errors.ts';
import { hex, SECRET, sealed } from '../../password.ts';
import type { Grant } from '../../protocol.ts';
import { AVATARS, slugOf } from '../../social.ts';
import { Refused } from '../requests.ts';
import { name as nameIn } from '../seating.ts';
import { issue, sessionKey } from '../sessions.ts';
import { type Ask, signed } from './asking.ts';
import { freeName } from './profiles.ts';

const WRONG = 'nome o password sbagliati';

interface Lock {
  readonly account: string;
  readonly name: string;
  readonly salt: string;
  readonly seal: string;
}

async function lockOf(db: D1Database, slug: string): Promise<Lock | null> {
  return db.prepare('SELECT p.account, p.name, s.salt, s.seal FROM profiles p JOIN passwords s ON s.account = p.account WHERE p.slug = ?').bind(slug).first<Lock>();
}

async function decoy(secret: string | undefined, slug: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', sessionKey(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`salt ${slug}`)));
}

async function guarded({ env }: Ask, slug: string): Promise<void> {
  const { success } = await env.LIMITER.limit({ key: `password ${slug}` });
  if (!success) throw new Refused(429, 'troppi tentativi');
}

export async function salt({ env, db, body }: Ask): Promise<string> {
  const slug = slugOf(nameIn(body.name));
  return (await lockOf(db, slug))?.salt ?? decoy(env.SESSION_SECRET, slug);
}

export async function register({ env, db, now, body }: Ask): Promise<Grant> {
  const { name, slug } = await freeName(db, body.name, null);
  const [grain, proof] = [text(body.salt, SECRET), text(body.proof, SECRET)];
  const account = `password-${crypto.randomUUID()}`;
  await db.batch([
    db.prepare('INSERT INTO accounts (id) VALUES (?)').bind(account),
    db.prepare('INSERT INTO passwords (account, salt, seal) VALUES (?, ?, ?)').bind(account, grain, await sealed(proof)),
    db.prepare("INSERT INTO profiles (account, slug, name, avatar, role, at, seen, busy) VALUES (?, ?, ?, ?, 'player', ?, ?, 0)").bind(account, slug, name, AVATARS[0], now, now),
  ]);
  return issue({ account, name }, sessionKey(env.SESSION_SECRET));
}

export async function enterWith(ask: Ask): Promise<Grant> {
  const { env, db, body } = ask;
  const slug = slugOf(nameIn(body.name));
  const given = await sealed(text(body.proof, SECRET));
  await guarded(ask, slug);
  const lock = await lockOf(db, slug);
  if (lock?.seal !== given) throw new Refused(400, WRONG);
  return issue(lock, sessionKey(env.SESSION_SECRET));
}

export async function changePassword(ask: Ask): Promise<null> {
  const { db, body } = ask;
  const account = signed(ask);
  const given = await sealed(text(body.proof, SECRET));
  const [grain, renewed] = [text(body.salt, SECRET), text(body.renewed, SECRET)];
  await guarded(ask, account);
  const { meta } = await db.prepare('UPDATE passwords SET salt = ?, seal = ? WHERE account = ? AND seal = ?').bind(grain, await sealed(renewed), account, given).run();
  refuse(meta.changes === 0, 'la password di adesso non è giusta');
  return null;
}
