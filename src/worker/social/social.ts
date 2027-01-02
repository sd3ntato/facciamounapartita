import { record } from '../../fields.ts';
import { answer } from '../replying.ts';
import type { Env } from '../env.ts';
import { bodyOf, callerOf } from '../requests.ts';
import { changePassword, enterWith, leaveAll, register, renewRecovery, salt } from './access.ts';
import { type Ask, callingAccount } from './asking.ts';
import { complain } from './complaints.ts';
import { award, cancel, claim, createCup, cup, cups, enter, expel, retire } from './cups.ts';
import { answered, befriend, block, invite } from './friends.ts';
import { me } from './me.ts';
import { notices } from './notices.ts';
import { keepFavourites } from './favourites.ts';
import { keepTastes } from './tastes.ts';
import { attach, pictureNamed, sentPicture } from './pictures.ts';
import { player, ranking } from './players.ts';
import { deleteAccount, mute, rename, saveProfile } from './profiles.ts';
import { placed, signSolved, solitary, solved } from './solitary.ts';
import { absolve, like, post, remove, report, wall } from './wall.ts';

type Action = (ask: Ask) => Promise<unknown>;

const READS: Readonly<Record<string, Action>> = { me, salt, notices, player, ranking, wall, cups, cup, solitary };
const WRITES: Readonly<Record<string, Action>> = { 'leave-all': leaveAll, profile: saveProfile, delete: deleteAccount, friend: befriend, block, invite, answered, like, report, absolve, remove, complain, mute, rename, retire, enter, expel, cancel, award, claim, solved, placed, favourites: keepFavourites, tastes: keepTastes, 'sign-solved': signSolved };
const TOLD: Readonly<Record<string, Action>> = { post, 'new-cup': createCup, register, 'enter-with': enterWith, password: changePassword, recovery: renewRecovery };

export interface Social {
  readonly method: 'GET' | 'POST';
  readonly guarded: boolean;
  readonly limiter: RateLimit;
  readonly handle: (request: Request, env: Env) => Promise<Response>;
}

async function asked(request: Request, env: Env, body: Ask['body']): Promise<Ask> {
  return { env, db: env.DB, now: Date.now(), account: await callingAccount(request, env, request.method !== 'POST'), caller: callerOf(request), body };
}

function performing(action: Action, body: (request: Request) => Promise<unknown>): Social['handle'] {
  return (request, env) => answer(400, async () => action(await asked(request, env, request.method === 'POST' ? record(await body(request)) : Object.fromEntries(new URL(request.url).searchParams))));
}

function attaching(request: Request, env: Env): Promise<Response> {
  return answer(400, async () => attach(await asked(request, env, {}), await sentPicture(request)));
}

function named(actions: Readonly<Record<string, Action>>, name: string): Action | null {
  return Object.hasOwn(actions, name) ? actions[name] ?? null : null;
}

export function social(name: string, env: Env): Social | null {
  if (name === 'pictures') return { method: 'GET', guarded: false, limiter: env.COMMUNITY, handle: pictureNamed };
  if (name === 'picture') return { method: 'POST', guarded: true, limiter: env.COMMUNITY, handle: attaching };
  const read = named(READS, name);
  if (read !== null) return { method: 'GET', guarded: false, limiter: env.COMMUNITY, handle: performing(read, bodyOf) };
  const told = named(TOLD, name);
  const written = told ?? named(WRITES, name);
  return written === null ? null : { method: 'POST', guarded: true, limiter: told === null ? env.COMMUNITY : env.OPINIONS, handle: performing(written, bodyOf) };
}
