import { text } from '../../fields.ts';
import { refuse } from '../../game/errors.ts';
import { hex, SECRET, sealed } from '../../password.ts';
import { Refused } from '../requests.ts';
import { sessionKey } from '../sessions.ts';
import type { Ask } from './asking.ts';

const NEWCOMERS_A_DAY = 10;
const DAY = 24 * 60 * 60 * 1000;

export async function keyed(secret: string | undefined, words: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', sessionKey(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(words)));
}

export async function guarded({ env }: Ask, whose: string): Promise<void> {
  const { success } = await env.COMMUNITY.limit({ key: `password ${whose}` });
  if (!success) throw new Refused(429, 'troppi tentativi');
}

export async function insistPassword(ask: Ask, account: string): Promise<void> {
  const seal = await ask.db.prepare('SELECT seal FROM passwords WHERE account = ?').bind(account).first<string>('seal');
  if (seal === null) return;
  refuse(ask.body.proof === undefined, 'scrivi la password di adesso');
  await guarded(ask, account);
  refuse(await sealed(text(ask.body.proof, SECRET)) !== seal, 'la password di adesso non è giusta');
}

export async function welcomeOne({ env, db, now, caller }: Ask): Promise<void> {
  const day = Math.floor(now / DAY);
  const mark = await keyed(env.SESSION_SECRET, `arrival ${String(day)} ${caller}`);
  const [, counted] = await db.batch<{ readonly made: number }>([
    db.prepare('DELETE FROM arrivals WHERE day < ?').bind(day),
    db.prepare('INSERT INTO arrivals (mark, day, made) VALUES (?, ?, 1) ON CONFLICT (mark) DO UPDATE SET made = made + 1 RETURNING made').bind(mark, day),
  ]);
  const made = counted?.results[0]?.made;
  if (made === undefined) throw new Error('the database did not count the new accounts');
  refuse(made > NEWCOMERS_A_DAY, 'da questa connessione oggi sono già nati tanti account, riprova domani');
}
