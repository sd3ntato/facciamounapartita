import { GameError } from '../../game/errors.ts';
import { ACCESS_NEEDED, PROFILE_NEEDED, validSlug } from '../../social.ts';
import type { Env } from '../env.ts';
import { bearer, Refused } from '../requests.ts';
import { accountOf, sessionKey } from '../sessions.ts';

export interface Ask {
  readonly env: Env;
  readonly db: D1Database;
  readonly now: number;
  readonly account: string | null;
  readonly body: Readonly<Record<string, unknown>>;
}

export interface Member {
  readonly account: string;
  readonly name: string;
  readonly avatar: string;
  readonly role: 'player' | 'moderator' | 'muted';
  readonly seen: number;
  readonly busy: number;
}

const MEMBER = 'SELECT account, name, avatar, role, seen, busy FROM profiles';

export async function callingAccount(request: Request, env: Env, reading: boolean): Promise<string | null> {
  if (!request.headers.has('Authorization')) return null;
  try {
    return await accountOf(bearer(request), sessionKey(env.SESSION_SECRET));
  } catch (error) {
    if (reading && (error instanceof GameError || error instanceof Refused)) return null;
    if (error instanceof GameError) throw new Refused(ACCESS_NEEDED, error.message);
    throw error;
  }
}

export function signed({ account }: Ask): string {
  if (account === null) throw new Refused(ACCESS_NEEDED, 'prima accedi con Google');
  return account;
}

export async function memberOf({ db, account }: Ask): Promise<Member | null> {
  return account === null ? null : db.prepare(`${MEMBER} WHERE account = ?`).bind(account).first<Member>();
}

export async function member(ask: Ask): Promise<Member> {
  signed(ask);
  const found = await memberOf(ask);
  if (found === null) throw new Refused(PROFILE_NEEDED, 'prima scegli il nome del tuo profilo');
  return found;
}

export async function memberCalled(db: D1Database, slug: unknown): Promise<Member> {
  const found = typeof slug === 'string' && validSlug(slug) ? await db.prepare(`${MEMBER} WHERE slug = ?`).bind(slug).first<Member>() : null;
  if (found === null) throw new Refused(404, 'giocatore non trovato');
  return found;
}

export async function moderator(ask: Ask): Promise<Member> {
  const found = await member(ask);
  if (found.role !== 'moderator') throw new Refused(403, 'solo per chi modera');
  return found;
}
