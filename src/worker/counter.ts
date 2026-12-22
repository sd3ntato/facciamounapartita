import { GameError } from '../game/errors.ts';
import { COUNTER } from '../visiting.ts';
import type { Env } from './env.ts';
import { bodyOf, Refused } from './requests.ts';
import { dayOf, happening, isRobot } from './visits.ts';

const OURS = 'nostro=1';
const COOKIE = `${OURS}; Path=${COUNTER}; Max-Age=34560000; HttpOnly; Secure; SameSite=Strict`;
const INSERT = 'INSERT INTO events (day, at, view, page, device, kind, detail, value) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

export function uncounted(): Response {
  return new Response('Ok, questo dispositivo non viene contato.', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Set-Cookie': COOKIE },
  });
}

function ignored(request: Request): boolean {
  return request.headers.get('Cookie')?.split('; ').includes(OURS) === true || isRobot(request.headers.get('User-Agent'));
}

export async function countVisit(request: Request, env: Env): Promise<Response> {
  if (ignored(request)) return new Response(null, { status: 204 });
  try {
    const { view, page, device, kind, detail, value } = happening(await bodyOf(request));
    const at = Date.now();
    await env.DB.prepare(INSERT).bind(dayOf(at), at, view, page, device, kind, detail, value).run();
  } catch (error) {
    if (error instanceof Refused) return new Response(error.message, { status: error.status });
    if (error instanceof GameError) return new Response(error.message, { status: 400 });
    throw error;
  }
  return new Response(null, { status: 204 });
}
