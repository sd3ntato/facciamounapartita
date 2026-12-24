import { GameError } from '../game/errors.ts';
import type { GameName } from '../game/rules.ts';
import type { Grant, Stats } from '../protocol.ts';
import type { Today } from '../ranking.ts';
import { enrol, statsOf } from './accounts.ts';
import { todayOf } from './daily.ts';
import type { Env } from './env.ts';
import { bearer, credentialOf, Refused } from './requests.ts';
import { accountOf, fromGoogle, issue, sessionKey } from './sessions.ts';

async function answer(work: () => Promise<Grant | Stats | Today>): Promise<Response> {
  try {
    return Response.json(await work(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof Refused) return new Response(error.message, { status: error.status });
    if (error instanceof GameError) return new Response(error.message, { status: 401 });
    throw error;
  }
}

export function openSession(request: Request, env: Env): Promise<Response> {
  return answer(async () => {
    const identity = await fromGoogle(await credentialOf(request));
    await enrol(env.DB, identity.account);
    return issue(identity, sessionKey(env.SESSION_SECRET));
  });
}

export function myStats(request: Request, env: Env, game: GameName): Promise<Response> {
  return answer(async () => statsOf(env.DB, game, await accountOf(bearer(request), sessionKey(env.SESSION_SECRET))));
}

export function daily(request: Request, env: Env, game: GameName): Promise<Response> {
  return answer(() => todayOf(request, env, game));
}
