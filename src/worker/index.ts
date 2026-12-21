import { TOKEN_PATTERN } from '../game/random.ts';
import { myStats, openSession } from './api.ts';
import type { Env } from './env.ts';

export { Table } from './table.ts';

const TABLES = '/api/tables/';

function refusal(status: number, text: string): Response {
  return new Response(text, { status });
}

async function limited(request: Request, env: Env): Promise<boolean> {
  const address = request.headers.get('CF-Connecting-IP');
  if (address === null) throw new Error('CF-Connecting-IP is missing');
  const { success } = await env.LIMITER.limit({ key: address });
  return !success;
}

function table(request: Request, env: Env, url: URL): Promise<Response> | Response {
  const code = url.pathname.slice(TABLES.length);
  if (!TOKEN_PATTERN.test(code)) return refusal(404, 'not found');
  if (request.headers.get('Upgrade') !== 'websocket') return refusal(426, 'expected a websocket');
  return env.TABLES.getByName(code).fetch(request);
}

interface Route {
  readonly method: string;
  readonly guarded: boolean;
  readonly handle: (request: Request, env: Env, url: URL) => Promise<Response> | Response;
}

function route(url: URL): Route | null {
  if (url.pathname === '/api/session') return { method: 'POST', guarded: true, handle: openSession };
  if (url.pathname === '/api/me') return { method: 'GET', guarded: false, handle: myStats };
  if (url.pathname.startsWith(TABLES)) return { method: 'GET', guarded: true, handle: table };
  return null;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const found = route(url);
    if (found === null) return refusal(404, 'not found');
    if (request.method !== found.method) return refusal(405, 'method not allowed');
    if (found.guarded && request.headers.get('Origin') !== url.origin) return refusal(403, 'forbidden origin');
    if (await limited(request, env)) return refusal(429, 'too many requests, wait a minute');
    return found.handle(request, env, url);
  },
} satisfies ExportedHandler<Env>;
