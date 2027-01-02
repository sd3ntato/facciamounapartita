import { TOKEN_PATTERN } from '../game/random.ts';
import { RENEWAL, SESSION } from '../protocol.ts';
import { SOCIAL } from '../social.ts';
import { PLAYS } from '../studying.ts';
import { COUNTER } from '../visiting.ts';
import { daily, myStats, openSession, renewSession } from './api.ts';
import { countPlay, countVisit, uncounted } from './counter.ts';
import { FEEDBACK } from '../feedback.ts';
import { TESTERS } from '../testers.ts';
import type { Env } from './env.ts';
import { keepFeedback } from './feedback.ts';
import { CUP, cupPage, playerPage, PLAYERS } from './pages.ts';
import { doorOf, partyOf } from './party.ts';
import { callerOf } from './requests.ts';
import { roomPath, roomsOf } from './rooms.ts';
import { keepTester } from './testers.ts';
import { social } from './social/social.ts';

export { BologneseQueue, BologneseTable, TarocchinoQueue, TarocchinoTable, BeloteQueue, BeloteTable, TerziglioQueue, TerziglioTable, TelesinaQueue, TelesinaTable, ZecchinettaQueue, ZecchinettaTable, TrentunoQueue, TrentunoTable, PeppaQueue, PeppaTable, UomoNeroQueue, UomoNeroTable, AsinoQueue, AsinoTable, QuindiciQueue, QuindiciTable, AssoQueue, AssoTable, BestiaQueue, BestiaTable, PokeratoQueue, PokeratoTable, PinellaQueue, PinellaTable, DubitoQueue, DubitoTable, CucuQueue, CucuTable, SevenQueue, SevenTable, BriscolaQueue, BriscolaTable, BurracoQueue, BurracoTable, CanastaQueue, CanastaTable, ChiamataQueue, ChiamataTable, CirullaQueue, CirullaTable, MachiavelliQueue, MachiavelliTable, MarafoneQueue, MarafoneTable, FieraQueue, FieraTable, PerdereQueue, PerdereTable, PinnacolaQueue, PinnacolaTable, Queue, RaminoQueue, RaminoTable, RubamazzoQueue, RubamazzoTable, ScopaQueue, ScopaTable, ScoponeQueue, ScoponeTable, StoppaQueue, StoppaTable, Table, TressetteQueue, TressetteTable } from './tables.ts';
export { Counter } from './chips.ts';

const API = '/api/';
const TABLES = 'tables/';
const UNCOUNTED = '/non-contarmi';

function refusal(status: number, text: string): Response {
  return new Response(text, { status });
}

async function limited(request: Request, limiter: RateLimit): Promise<boolean> {
  const { success } = await limiter.limit({ key: callerOf(request) });
  return !success;
}

function upgraded(request: Request, target: Fetcher): Promise<Response> | Response {
  return request.headers.get('Upgrade') === 'websocket' ? target.fetch(request) : refusal(426, 'expected a websocket');
}

interface Route {
  readonly method: string;
  readonly guarded: boolean;
  readonly limiter: RateLimit;
  readonly handle: (request: Request, env: Env) => Promise<Response> | Response;
}

function played(path: string, env: Env): Route | null {
  if (!path.startsWith(API)) return null;
  const { game, rest } = roomPath(path.slice(API.length));
  const { table, queue } = roomsOf(env, game);
  if (rest === 'me') return { method: 'GET', guarded: false, limiter: env.LIMITER, handle: request => myStats(request, env, game) };
  if (rest === 'daily') return { method: 'GET', guarded: false, limiter: env.VISITS, handle: request => daily(request, env, game) };
  if (rest === 'queue') return { method: 'GET', guarded: true, limiter: env.LIMITER, handle: request => upgraded(request, queue()) };
  if (!rest.startsWith(TABLES)) return null;
  const code = rest.slice(TABLES.length);
  return { method: 'GET', guarded: true, limiter: env.LIMITER, handle: request => (TOKEN_PATTERN.test(code) ? upgraded(request, table(code)) : refusal(404, 'not found')) };
}

function route(path: string, env: Env): Route | null {
  if (path === SESSION) return { method: 'POST', guarded: true, limiter: env.LIMITER, handle: openSession };
  if (path === RENEWAL) return { method: 'POST', guarded: true, limiter: env.LIMITER, handle: renewSession };
  if (path === COUNTER) return { method: 'POST', guarded: true, limiter: env.VISITS, handle: countVisit };
  if (path === PLAYS) return { method: 'POST', guarded: true, limiter: env.VISITS, handle: countPlay };
  if (path === FEEDBACK) return { method: 'POST', guarded: true, limiter: env.OPINIONS, handle: keepFeedback };
  if (path === TESTERS) return { method: 'POST', guarded: true, limiter: env.OPINIONS, handle: keepTester };
  if (path === UNCOUNTED) return { method: 'GET', guarded: false, limiter: env.LIMITER, handle: uncounted };
  if (path.startsWith(PLAYERS)) return { method: 'GET', guarded: false, limiter: env.VISITS, handle: playerPage };
  if (path.startsWith(CUP)) return { method: 'GET', guarded: false, limiter: env.VISITS, handle: cupPage };
  if (path.startsWith(SOCIAL)) return social(path.slice(SOCIAL.length), env);
  const door = doorOf(path);
  if (door !== null) return { method: 'GET', guarded: true, limiter: env.LIMITER, handle: request => upgraded(request, partyOf(env, door)) };
  return played(path, env);
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const found = route(url.pathname, env);
    if (found === null) return refusal(404, 'not found');
    if ((request.method === 'HEAD' ? 'GET' : request.method) !== found.method) return refusal(405, 'method not allowed');
    if (found.guarded && request.headers.get('Origin') !== url.origin) return refusal(403, 'forbidden origin');
    if (await limited(request, found.limiter)) return refusal(429, 'too many requests, wait a minute');
    return found.handle(request, env);
  },
} satisfies ExportedHandler<Env>;
