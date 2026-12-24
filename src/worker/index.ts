import { TOKEN_PATTERN } from '../game/random.ts';
import type { GameName } from '../game/rules.ts';
import { PLAYS } from '../studying.ts';
import { COUNTER } from '../visiting.ts';
import { daily, myStats, openSession } from './api.ts';
import { countPlay, countVisit, uncounted } from './counter.ts';
import { FEEDBACK } from '../feedback.ts';
import type { Env } from './env.ts';
import { keepFeedback } from './feedback.ts';
import { callerOf } from './requests.ts';

export { BriscolaQueue, BriscolaTable, BurracoQueue, BurracoTable, Queue, ScopaQueue, ScopaTable, Table, TressetteQueue, TressetteTable } from './tables.ts';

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

interface Rooms {
  readonly game: GameName;
  readonly path: string;
  readonly table: (code: string) => Fetcher;
  readonly queue: () => Fetcher;
}

function roomsOf(env: Env): Rooms[] {
  return [
    { game: 'briscola', path: `${API}briscola/`, table: code => env.BRISCOLA_TABLES.getByName(code), queue: () => env.BRISCOLA_QUEUE.getByName('queue') },
    { game: 'scopa', path: `${API}scopa/`, table: code => env.SCOPA_TABLES.getByName(code), queue: () => env.SCOPA_QUEUE.getByName('queue') },
    { game: 'burraco', path: `${API}burraco/`, table: code => env.BURRACO_TABLES.getByName(code), queue: () => env.BURRACO_QUEUE.getByName('queue') },
    { game: 'tressette', path: `${API}tressette/`, table: code => env.TRESSETTE_TABLES.getByName(code), queue: () => env.TRESSETTE_QUEUE.getByName('queue') },
    { game: 'scala40', path: API, table: code => env.TABLES.getByName(code), queue: () => env.QUEUE.getByName('queue') },
  ];
}

function played(path: string, env: Env): Route | null {
  const rooms = roomsOf(env).find(known => path.startsWith(known.path));
  if (rooms === undefined) return null;
  const rest = path.slice(rooms.path.length);
  if (rest === 'me') return { method: 'GET', guarded: false, limiter: env.LIMITER, handle: request => myStats(request, env, rooms.game) };
  if (rest === 'daily') return { method: 'GET', guarded: false, limiter: env.VISITS, handle: request => daily(request, env, rooms.game) };
  if (rest === 'queue') return { method: 'GET', guarded: true, limiter: env.LIMITER, handle: request => upgraded(request, rooms.queue()) };
  if (!rest.startsWith(TABLES)) return null;
  const code = rest.slice(TABLES.length);
  return { method: 'GET', guarded: true, limiter: env.LIMITER, handle: request => (TOKEN_PATTERN.test(code) ? upgraded(request, rooms.table(code)) : refusal(404, 'not found')) };
}

function route(path: string, env: Env): Route | null {
  if (path === '/api/session') return { method: 'POST', guarded: true, limiter: env.LIMITER, handle: openSession };
  if (path === COUNTER) return { method: 'POST', guarded: true, limiter: env.VISITS, handle: countVisit };
  if (path === PLAYS) return { method: 'POST', guarded: true, limiter: env.VISITS, handle: countPlay };
  if (path === FEEDBACK) return { method: 'POST', guarded: true, limiter: env.OPINIONS, handle: keepFeedback };
  if (path === UNCOUNTED) return { method: 'GET', guarded: false, limiter: env.LIMITER, handle: uncounted };
  return played(path, env);
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const found = route(url.pathname, env);
    if (found === null) return refusal(404, 'not found');
    if (request.method !== found.method) return refusal(405, 'method not allowed');
    if (found.guarded && request.headers.get('Origin') !== url.origin) return refusal(403, 'forbidden origin');
    if (await limited(request, found.limiter)) return refusal(429, 'too many requests, wait a minute');
    return found.handle(request, env);
  },
} satisfies ExportedHandler<Env>;
