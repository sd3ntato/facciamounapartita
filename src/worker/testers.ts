import { record, text } from '../fields.ts';
import type { Tester } from '../testers.ts';
import type { Env } from './env.ts';
import { failure } from './replying.ts';
import { bodyOf } from './requests.ts';

const EMAIL = /^(?=.{6,254}$)[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;.]{2,}$/u;

export function tester(value: unknown): Tester {
  return { email: text(record(value).email, EMAIL).toLowerCase() };
}

export async function keepTester(request: Request, env: Pick<Env, 'DB'>): Promise<Response> {
  try {
    const { email } = tester(await bodyOf(request));
    await env.DB.prepare('INSERT INTO testers (email, at) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(email, Date.now()).run();
  } catch (error) {
    return failure(error, 400);
  }
  return new Response(null, { status: 204 });
}
