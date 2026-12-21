import { createRemoteJWKSet, errors, jwtVerify, SignJWT } from 'jose';
import { GameError } from '../game/errors.ts';
import { GOOGLE_CLIENT_ID } from '../google.ts';
import type { Grant, Seating } from '../protocol.ts';

const GOOGLE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const ISSUER = 'scala40';
const ALGORITHM = 'HS256';
const LIFETIME = 30 * 24 * 60 * 60;
const MIN_SECRET = 32;
const GOOGLE_REFUSED = 'accesso con Google non valido';
const EXPIRED = 'accesso scaduto, rientra con Google';

export interface Identity {
  readonly account: string;
  readonly name: string | null;
}

export function sessionKey(secret: string | undefined): Uint8Array {
  if (secret === undefined || secret.length < MIN_SECRET) throw new Error('SESSION_SECRET is missing or too short');
  return new TextEncoder().encode(secret);
}

async function checked<T>(verification: Promise<T>, refusal: string): Promise<T> {
  try {
    return await verification;
  } catch (error) {
    if (error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)) throw new GameError(refusal);
    throw error;
  }
}

export async function fromGoogle(credential: string): Promise<Identity> {
  const { payload } = await checked(jwtVerify(credential, GOOGLE_KEYS, { issuer: GOOGLE_ISSUERS, audience: GOOGLE_CLIENT_ID, algorithms: ['RS256'] }), GOOGLE_REFUSED);
  if (typeof payload.sub !== 'string') throw new GameError(GOOGLE_REFUSED);
  return { account: payload.sub, name: typeof payload.given_name === 'string' ? payload.given_name : null };
}

export async function issue(identity: Identity, key: Uint8Array): Promise<Grant> {
  const expires = Math.floor(Date.now() / 1000) + LIFETIME;
  const session = await new SignJWT().setProtectedHeader({ alg: ALGORITHM }).setIssuer(ISSUER).setSubject(identity.account).setIssuedAt().setExpirationTime(expires).sign(key);
  return { session, expires, name: identity.name };
}

export async function identify(secret: string | undefined, order: Seating): Promise<string | null> {
  if (order.session === null) return null;
  try {
    return await accountOf(order.session, sessionKey(secret));
  } catch (error) {
    if (error instanceof GameError && order.type === 'resume' && order.token !== null) return null;
    throw error;
  }
}

export async function accountOf(session: string, key: Uint8Array): Promise<string> {
  const { payload } = await checked(jwtVerify(session, key, { issuer: ISSUER, algorithms: [ALGORITHM] }), EXPIRED);
  if (typeof payload.sub !== 'string') throw new GameError(EXPIRED);
  return payload.sub;
}
