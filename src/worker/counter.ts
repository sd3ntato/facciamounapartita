import { GameError } from '../game/errors.ts';
import { COUNTER } from '../visiting.ts';
import type { Env } from './env.ts';
import { played } from './plays.ts';
import { bodyOf, Refused } from './requests.ts';
import { dayOf, happening, isRobot } from './visits.ts';

const OURS = 'nostro=1';
const COOKIE = `${OURS}; Path=${COUNTER}; Max-Age=34560000; HttpOnly; Secure; SameSite=Strict`;
const INSERT = 'INSERT INTO events (day, at, view, page, device, kind, detail, value) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';
const UPSERT = 'INSERT INTO plays (id, day, at, view, page, device, data) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET at = excluded.at, data = excluded.data WHERE excluded.at >= plays.at';

export function uncounted(): Response {
  return new Response('Ok, questo dispositivo non viene contato.', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Set-Cookie': COOKIE },
  });
}

function ignored(request: Request): boolean {
  return request.headers.get('Cookie')?.split('; ').includes(OURS) === true || isRobot(request.headers.get('User-Agent'));
}

async function counted(request: Request, store: (body: unknown, at: number) => Promise<unknown>): Promise<Response> {
  if (ignored(request)) return new Response(null, { status: 204 });
  try {
    await store(await bodyOf(request), Date.now());
  } catch (error) {
    if (error instanceof Refused) return new Response(error.message, { status: error.status });
    if (error instanceof GameError) return new Response(error.message, { status: 400 });
    throw error;
  }
  return new Response(null, { status: 204 });
}

export function countVisit(request: Request, env: Env): Promise<Response> {
  return counted(request, (body, at) => {
    const { view, page, device, kind, detail, value } = happening(body);
    return env.DB.prepare(INSERT).bind(dayOf(at), at, view, page, device, kind, detail, value).run();
  });
}

export function countPlay(request: Request, env: Env): Promise<Response> {
  return counted(request, (body, at) => {
    const { id, view, page, device, ...data } = played(body);
    return env.DB.prepare(UPSERT).bind(id, dayOf(at), at, view, page, device, JSON.stringify(data)).run();
  });
}
