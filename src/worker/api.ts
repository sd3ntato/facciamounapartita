import type { GameName } from '../game/rules.ts';
import type { Grant, Stats } from '../protocol.ts';
import type { Today } from '../ranking.ts';
import { enrol, statsOf } from './accounts.ts';
import { answer } from './replying.ts';
import { todayOf } from './daily.ts';
import type { Env } from './env.ts';
import { bearer, credentialOf } from './requests.ts';
import { accountOf, fromGoogle, issue, renewed, sessionKey, versionOf } from './sessions.ts';

export function openSession(request: Request, env: Env): Promise<Response> {
  return answer<Grant>(401, async () => {
    const identity = await fromGoogle(await credentialOf(request));
    await enrol(env.DB, identity.account);
    const version = await versionOf(env.DB, identity.account);
    if (version === null) throw new Error('a new account was not kept');
    return issue(identity, version, sessionKey(env.SESSION_SECRET));
  });
}

export function renewSession(request: Request, env: Env): Promise<Response> {
  return answer<Grant>(401, () => renewed(env, bearer(request)));
}

export function myStats(request: Request, env: Env, game: GameName): Promise<Response> {
  return answer<Stats>(401, async () => statsOf(env.DB, game, await accountOf(env, bearer(request))));
}

export function daily(request: Request, env: Env, game: GameName): Promise<Response> {
  return answer<Today>(401, () => todayOf(request, env, game));
}
