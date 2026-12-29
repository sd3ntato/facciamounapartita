import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';
import { GameError } from '../game/errors.ts';
import { GOOGLE_CLIENT_ID } from '../google.ts';
import { type Challenge, type Grant, type Seating, SESSION_DAYS, type Signature } from '../protocol.ts';
import type { Enqueue, Watch } from '../queueing.ts';
import type { Env } from './env.ts';
import { checked } from './verified.ts';

const GOOGLE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const ISSUER = 'scala40';
const ALGORITHM = 'HS256';
const LIFETIME = SESSION_DAYS * 24 * 60 * 60;
const MIN_SECRET = 32;
const GOOGLE_REFUSED = 'accesso con Google non valido';
export const EXPIRED = 'accesso scaduto, rientra';

export interface Identity {
  readonly account: string;
  readonly name: string | null;
}

export function sessionKey(secret: string | undefined): Uint8Array {
  if (secret === undefined || secret.length < MIN_SECRET) throw new Error('SESSION_SECRET is missing or too short');
  return new TextEncoder().encode(secret);
}

export async function fromGoogle(credential: string): Promise<Identity> {
  const { payload } = await checked(jwtVerify(credential, GOOGLE_KEYS, { issuer: GOOGLE_ISSUERS, audience: GOOGLE_CLIENT_ID, algorithms: ['RS256'] }), GOOGLE_REFUSED);
  if (typeof payload.sub !== 'string') throw new GameError(GOOGLE_REFUSED);
  return { account: payload.sub, name: typeof payload.given_name === 'string' ? payload.given_name : null };
}

interface Claim {
  readonly account: string;
  readonly version: number;
}

type Keeper = Pick<Env, 'DB' | 'SESSION_SECRET'>;

export async function issue({ account, name }: Identity, version: number, key: Uint8Array): Promise<Grant> {
  const expires = Math.floor(Date.now() / 1000) + LIFETIME;
  const session = await new SignJWT({ version }).setProtectedHeader({ alg: ALGORITHM }).setIssuer(ISSUER).setSubject(account).setIssuedAt().setExpirationTime(expires).sign(key);
  return { session, expires, name };
}

export async function claimOf(session: string, key: Uint8Array): Promise<Claim> {
  const { payload } = await checked(jwtVerify(session, key, { issuer: ISSUER, algorithms: [ALGORITHM] }), EXPIRED);
  const { sub: account, version = 0 } = payload;
  if (typeof account !== 'string' || typeof version !== 'number') throw new GameError(EXPIRED);
  return { account, version };
}

export async function versionOf(db: D1Database, account: string): Promise<number | null> {
  return db.prepare('SELECT version FROM accounts WHERE id = ?').bind(account).first<number>('version');
}

export function closeSessions(db: D1Database, account: string): D1PreparedStatement {
  return db.prepare('UPDATE accounts SET version = version + 1 WHERE id = ? RETURNING version').bind(account);
}

async function validClaim({ DB, SESSION_SECRET }: Keeper, session: string): Promise<Claim> {
  const claim = await claimOf(session, sessionKey(SESSION_SECRET));
  if (await versionOf(DB, claim.account) !== claim.version) throw new GameError(EXPIRED);
  return claim;
}

export async function accountOf(env: Keeper, session: string): Promise<string> {
  return (await validClaim(env, session)).account;
}

export async function renewed(env: Keeper, session: string): Promise<Grant> {
  const { account, version } = await validClaim(env, session);
  return issue({ account, name: null }, version, sessionKey(env.SESSION_SECRET));
}

async function seatedAccount({ DB, SESSION_SECRET }: Keeper, session: string): Promise<string> {
  const { account, version } = await claimOf(session, sessionKey(SESSION_SECRET));
  const current = await versionOf(DB, account).catch((error: unknown) => {
    console.error(error);
    return version;
  });
  if (current !== version) throw new GameError(EXPIRED);
  return account;
}

export async function identify(env: Keeper, order: Seating | Challenge | Signature | Enqueue | Watch): Promise<string | null> {
  if (order.session === null) return null;
  try {
    return await seatedAccount(env, order.session);
  } catch (error) {
    if (error instanceof GameError && order.type === 'resume' && order.token !== null) return null;
    throw error;
  }
}
