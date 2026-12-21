import { GameError } from '../game/errors.ts';
import type { Grant, Stats } from '../protocol.ts';
import { enrol, statsOf } from './accounts.ts';
import type { Env } from './env.ts';
import { record } from './fields.ts';
import { jwt } from './seating.ts';
import { accountOf, fromGoogle, issue, sessionKey } from './sessions.ts';

const MAX_BODY = 4096;
const BEARER = 'Bearer ';

class Refused extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function answer(work: () => Promise<Grant | Stats>): Promise<Response> {
  try {
    return Response.json(await work(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof Refused) return new Response(error.message, { status: error.status });
    if (error instanceof GameError) return new Response(error.message, { status: 401 });
    throw error;
  }
}

async function credentialOf(request: Request): Promise<string> {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Refused(413, 'request too large');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Refused(400, 'malformed request');
  }
  return jwt(record(body).credential);
}

function bearer(request: Request): string {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith(BEARER)) throw new Refused(401, 'missing session');
  return jwt(header.slice(BEARER.length));
}

export function openSession(request: Request, env: Env): Promise<Response> {
  return answer(async () => {
    const identity = await fromGoogle(await credentialOf(request));
    await enrol(env.DB, identity.account);
    return issue(identity, sessionKey(env.SESSION_SECRET));
  });
}

export function myStats(request: Request, env: Env): Promise<Response> {
  return answer(async () => statsOf(env.DB, await accountOf(bearer(request), sessionKey(env.SESSION_SECRET))));
}
