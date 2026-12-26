import { failure } from './replying.ts';
import type { Env } from './env.ts';
import { opinion } from './opinion.ts';
import { bodyOf } from './requests.ts';

export async function keepFeedback(request: Request, env: Env): Promise<Response> {
  try {
    const { game, device, text } = opinion(await bodyOf(request));
    await env.DB.prepare('INSERT INTO feedback (at, game, device, text) VALUES (?, ?, ?, ?)').bind(Date.now(), game, device, text).run();
  } catch (error) {
    return failure(error, 400);
  }
  return new Response(null, { status: 204 });
}
